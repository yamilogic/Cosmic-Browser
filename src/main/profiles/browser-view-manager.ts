import {
  type BrowserWindow,
  type Rectangle,
  WebContentsView
} from 'electron'
import type { PassiveNetworkMonitor } from '../network/passive-network-monitor'
import { join } from 'node:path'
import type { AppId, AvailableWorkspace, DiscoveredWorkspace, WorkspaceThemePayload } from '../../shared/types'
import {
  parseTeamIdFromSlackClientUrl,
  resolvePinnedOpenUrl,
  slackClientUrlForTeam
} from '../../shared/slack-url'
import { log } from '../logging'
import {
  applySlackWebContentsTweaks,
  applyTeamsWebContentsTweaks,
  applyWhatsAppWebContentsTweaks,
  cardSessionWebPreferences,
  homeUrlForApp,
  injectHideDmCss,
  isTeamsSignedInUrl,
  normalizeTeamsOpenUrl,
  partitionForCard,
  partitionForProfile,
  profileSessionWebPreferences,
  SLACK_CLIENT_URL,
  TEAMS_HOME_URL,
  WHATSAPP_WEB_URL
} from './session-partition'
import { syncGoogleSessionFromProfileToCard } from './google-session-sync'
import { wireNetworkAndContextMenu } from './view-context-menu'
import { ViewUnreadPoller } from './view-unread-poller'
import { ViewThemeSampler } from './view-theme-sampler'
import { WorkspaceDiscoveryRunner } from './workspace-discovery-runner'
import { ViewWorkspaceObserver } from './view-workspace-observer'
import { CustomLinkManager, customLinkKey } from './custom-link-manager'
import {
  checkCardSessionAuthenticated,
  detectCardPartitionSlackTeam
} from './card-session-verifier'
import { cardViewKey, resolveViewForApp, viewKey } from './view-resolver'
import { readPageTitleFromView, readSlackContextFromView } from './view-page-reader'
import { createCardWebEmbedView, navigateCardEmbedApp } from './card-embed-runner'

export { viewKey, cardViewKey, customLinkKey }

export type WorkspaceSeenHandler = (
  profileId: string,
  appId: AppId,
  workspace: {
    teamId: string
    teamName: string
    openUrl: string
    teamDomain?: string
    lastChannelName?: string
  }
) => void | Promise<void>

export type CardWorkspaceSeenHandler = (
  projectId: string,
  appId: AppId,
  workspace: {
    teamId: string
    teamName: string
    openUrl: string
    teamDomain?: string
    lastChannelName?: string
  }
) => void | Promise<void>

/**
 * One WebContentsView per profile+app. Switching attaches/detaches — never reloads.
 */
export class BrowserViewManager {
  private readonly views = new Map<string, WebContentsView>()
  private activeKey: string | null = null
  private secondaryKey: string | null = null
  private cardEmbedKey: string | null = null
  private cardEmbedBounds: Rectangle | null = null
  private lastBounds: Rectangle | null = null
  private secondaryBounds: Rectangle | null = null
  private embedHidden = false
  private workspaceSeenHandler: WorkspaceSeenHandler | null = null
  private cardWorkspaceSeenHandler: CardWorkspaceSeenHandler | null = null
  private activityHandler: (() => void) | null = null
  private networkMonitor: PassiveNetworkMonitor | null = null
  private getMainWindowFn: (() => BrowserWindow | null) | null = null

  private readonly unreadPoller: ViewUnreadPoller
  private readonly themeSampler: ViewThemeSampler
  private readonly workspaceObserver: ViewWorkspaceObserver
  private readonly discoveryRunner: WorkspaceDiscoveryRunner
  private readonly customLinkManager: CustomLinkManager

  constructor() {
    this.unreadPoller = new ViewUnreadPoller(() => this.views)
    this.themeSampler = new ViewThemeSampler(
      (k) => this.views.get(k),
      () => this.activeKey
    )
    this.workspaceObserver = new ViewWorkspaceObserver({
      getCardWorkspaceSeenHandler: () => this.cardWorkspaceSeenHandler,
      getWorkspaceSeenHandler: () => this.workspaceSeenHandler,
      isCardSessionAuthenticated: (projId, appId) => this.isCardSessionAuthenticated(projId, appId),
      getCurrentCardUrl: (projId, appId) => this.getCurrentCardUrl(projId, appId),
      getCurrentUrl: (profId, appId) => this.getCurrentUrl(profId, appId),
      getCurrentTeamId: (profId, appId) => this.getCurrentTeamId(profId, appId),
      readSlackContext: (profId, projId) => this.readSlackContext(profId, projId),
      readPageTitle: (profId, appId, projId) => this.readPageTitle(profId, appId, projId)
    })
    this.discoveryRunner = new WorkspaceDiscoveryRunner({
      getOrCreate: (profId, appId) => this.getOrCreate(profId, appId),
      getView: (k) => this.views.get(k),
      getCurrentTeamId: (profId, appId) => this.getCurrentTeamId(profId, appId),
      getCurrentUrl: (profId, appId) => this.getCurrentUrl(profId, appId),
      readPageTitle: (profId, appId) => this.readPageTitle(profId, appId),
      navigateToWorkspace: (profId, appId, input) => this.navigateToWorkspace(profId, appId, input)
    })
    this.customLinkManager = new CustomLinkManager({
      getView: (k) => this.views.get(k),
      setView: (k, v) => this.views.set(k, v),
      deleteView: (k) => this.views.delete(k),
      getActiveKey: () => this.activeKey,
      setActiveKey: (k) => {
        this.activeKey = k
      },
      getCardEmbedKey: () => this.cardEmbedKey,
      clearCardEmbed: (win) => this.clearCardSlackEmbed(win),
      setLastBounds: (b) => {
        this.lastBounds = b
      },
      isEmbedHidden: () => this.embedHidden,
      noteActivity: () => this.noteActivity(),
      resetLastEmittedThemeKey: () => this.themeSampler.resetLastEmittedThemeKey()
    })
  }

  setNetworkMonitor(monitor: PassiveNetworkMonitor): void {
    this.networkMonitor = monitor
  }

  setMainWindowGetter(fn: () => BrowserWindow | null): void {
    this.getMainWindowFn = fn
  }

  setActivityHandler(handler: (() => void) | null): void {
    this.activityHandler = handler
  }

  getExistingView(profileId: string, appId: AppId): WebContentsView | null {
    const key = viewKey(profileId, appId)
    const view = this.views.get(key)
    if (!view || view.webContents.isDestroyed()) {
      return null
    }
    return view
  }

  getExistingCardView(projectId: string, appId: AppId): WebContentsView | null {
    const key = cardViewKey(projectId, appId)
    const view = this.views.get(key)
    if (!view || view.webContents.isDestroyed()) {
      return null
    }
    return view
  }

  findViewForApp(appId: AppId, projectId?: string, profileId?: string): WebContentsView | null {
    return resolveViewForApp(this.views, this.cardEmbedKey, appId, projectId, profileId)
  }

  noteActivity(): void {
    this.activityHandler?.()
  }

  setWorkspaceSeenHandler(handler: WorkspaceSeenHandler | null): void {
    this.workspaceSeenHandler = handler
  }

  setCardWorkspaceSeenHandler(handler: CardWorkspaceSeenHandler | null): void {
    this.cardWorkspaceSeenHandler = handler
  }

  setThemeHandler(handler: ((payload: WorkspaceThemePayload) => void) | null): void {
    this.themeSampler.setThemeHandler(handler)
  }

  setUnreadHandler(handler: ((counts: Record<string, number>) => void) | null): void {
    this.unreadPoller.setUnreadHandler(handler)
  }

  getUnreadCounts(): Record<string, number> {
    return this.unreadPoller.getUnreadCounts()
  }

  getActiveKey(): string | null {
    return this.activeKey
  }

  getSecondaryKey(): string | null {
    return this.secondaryKey
  }

  sampleAndEmitSlackTheme(profileId: string, teamId?: string): void {
    this.themeSampler.sampleAndEmitSlackTheme(profileId, teamId)
  }

  emitDefaultTheme(profileId: string, appId: AppId | 'default' = 'default'): void {
    this.themeSampler.emitDefaultTheme(profileId, appId)
  }

  static partitionFor(profileId: string, appId: AppId = 'slack'): string {
    return partitionForProfile(profileId, appId)
  }

  static clientUrl(): string {
    return SLACK_CLIENT_URL
  }

  static teamsHomeUrl(): string {
    return TEAMS_HOME_URL
  }

  static whatsappWebUrl(): string {
    return WHATSAPP_WEB_URL
  }

  static workspaceClientUrl(teamId: string): string {
    return slackClientUrlForTeam(teamId)
  }

  getOrCreate(profileId: string, appId: AppId, options?: { deferLoad?: boolean }): WebContentsView {
    const key = viewKey(profileId, appId)
    const existing = this.views.get(key)
    if (existing) {
      return existing
    }

    const view = new WebContentsView({
      webPreferences: profileSessionWebPreferences(profileId, appId)
    })
    view.setBackgroundColor(appId === 'whatsapp' ? '#111B21' : '#0C0D11')
    view.webContents.setZoomFactor(1)

    if (appId === 'teams') {
      applyTeamsWebContentsTweaks(view.webContents)
    } else if (appId === 'whatsapp') {
      applyWhatsAppWebContentsTweaks(view.webContents)
    } else {
      applySlackWebContentsTweaks(view.webContents)
    }

    view.webContents.on('dom-ready', () => {
      if (appId === 'slack') {
        injectHideDmCss(view.webContents)
      }
    })

    this.workspaceObserver.wirePassiveCapture(profileId, appId, view, key)
    this.unreadPoller.wireUnread(profileId, appId, view)
    wireNetworkAndContextMenu(
      view,
      partitionForProfile(profileId, appId),
      this.networkMonitor,
      this.getMainWindowFn
    )

    if (!options?.deferLoad) {
      void view.webContents.loadURL(homeUrlForApp(appId))
    }
    this.views.set(key, view)
    log.info('browser view created', {
      profileId,
      appId,
      partition: partitionForProfile(profileId, appId),
      deferLoad: Boolean(options?.deferLoad)
    })
    return view
  }

  getOrCreateCardView(
    projectId: string,
    appId: AppId,
    options?: { deferLoad?: boolean }
  ): WebContentsView {
    const key = cardViewKey(projectId, appId)
    const existing = this.views.get(key)
    if (existing && !existing.webContents.isDestroyed()) {
      return existing
    }

    const webPrefs = cardSessionWebPreferences(projectId, appId)
    const view = new WebContentsView({
      webPreferences: {
        ...webPrefs,
        backgroundThrottling: false,
        preload: join(__dirname, '../preload/index.js')
      }
    })
    view.setBounds({ x: -10000, y: -10000, width: 1280, height: 900 })
    view.setBackgroundColor(appId === 'whatsapp' ? '#111B21' : '#0C0D11')

    if (appId === 'teams') {
      applyTeamsWebContentsTweaks(view.webContents)
    } else if (appId === 'whatsapp') {
      applyWhatsAppWebContentsTweaks(view.webContents)
    } else {
      applySlackWebContentsTweaks(view.webContents)
    }

    this.workspaceObserver.wireCardPassiveCapture(projectId, appId, view, key)
    wireNetworkAndContextMenu(
      view,
      partitionForCard(projectId, appId),
      this.networkMonitor,
      this.getMainWindowFn
    )

    view.webContents.on('dom-ready', () => {
      if (appId === 'slack') {
        injectHideDmCss(view.webContents)
      }
    })

    if (!options?.deferLoad) {
      void view.webContents.loadURL(homeUrlForApp(appId))
    }
    this.views.set(key, view)
    log.info('card browser view created', {
      projectId,
      appId,
      partition: partitionForCard(projectId, appId),
      deferLoad: Boolean(options?.deferLoad)
    })
    return view
  }

  async navigateToWorkspace(
    profileId: string,
    appId: AppId,
    input: { teamId: string; openUrl?: string; teamDomain?: string; teamName?: string }
  ): Promise<string> {
    const view = this.getOrCreate(profileId, appId)
    const url =
      appId === 'slack'
        ? resolvePinnedOpenUrl(input)
        : normalizeTeamsOpenUrl(input.openUrl?.trim() || TEAMS_HOME_URL)

    await view.webContents.loadURL(url)

    if (appId === 'slack') {
      const landedTeamId = await this.waitForSlackTeamId(profileId, 15_000)
      if (!landedTeamId) {
        const label = input.teamName?.trim() || input.teamId
        throw new Error(
          `Slack did not open "${label}". Sync workspaces, or open it with Slack’s Open button first.`
        )
      }
      await this.workspaceObserver.emitWorkspaceSeen(profileId, appId)
      void this.sampleAndEmitSlackTheme(profileId, landedTeamId)
      return landedTeamId
    }

    const ok = await this.waitForTeamsLoggedIn(profileId, 15_000)
    if (!ok) {
      const label = input.teamName?.trim() || input.teamId
      throw new Error(
        `Teams did not open "${label}". Sign in to Teams first, then Sync workspaces.`
      )
    }
    await this.workspaceObserver.emitWorkspaceSeen(profileId, appId)
    this.emitDefaultTheme(profileId, 'teams')
    return input.teamId
  }

  async waitForSlackTeamId(profileId: string, timeoutMs: number): Promise<string | null> {
    return this.discoveryRunner.waitForSlackTeamId(profileId, timeoutMs)
  }

  async waitForTeamsLoggedIn(profileId: string, timeoutMs: number): Promise<boolean> {
    return this.discoveryRunner.waitForTeamsLoggedIn(profileId, timeoutMs)
  }

  async ensureTeamsAppLoaded(profileId: string): Promise<void> {
    return this.discoveryRunner.ensureTeamsAppLoaded(profileId)
  }

  async discoverWorkspaces(profileId: string, appId: AppId): Promise<DiscoveredWorkspace[]> {
    return this.discoveryRunner.discoverWorkspaces(profileId, appId)
  }

  async syncWorkspaces(profileId: string, appId: AppId): Promise<AvailableWorkspace[]> {
    return this.discoveryRunner.syncWorkspaces(profileId, appId)
  }

  async readSlackContext(
    profileId: string,
    projectId?: string
  ): Promise<{ workspaceName: string | null; channelName: string | null }> {
    const key = projectId ? cardViewKey(projectId, 'slack') : viewKey(profileId, 'slack')
    return readSlackContextFromView(this.views.get(key))
  }

  async readPageTitle(profileId: string, appId: AppId, projectId?: string): Promise<string | null> {
    const key = projectId ? cardViewKey(projectId, appId) : viewKey(profileId, appId)
    return readPageTitleFromView(this.views.get(key), appId)
  }

  getCurrentCardUrl(projectId: string, appId: AppId): string | null {
    const view = this.views.get(cardViewKey(projectId, appId))
    if (!view || view.webContents.isDestroyed()) {
      return null
    }
    return view.webContents.getURL()
  }

  getCurrentTeamId(profileId: string, appId: AppId): string | null {
    const url = this.getCurrentUrl(profileId, appId)
    if (!url) {
      return null
    }
    if (appId === 'slack') {
      return parseTeamIdFromSlackClientUrl(url)
    }
    if (appId === 'teams') {
      return isTeamsSignedInUrl(url) ? parseTeamIdFromSlackClientUrl(url) || 'teams-home' : null
    }
    return null
  }

  getCurrentUrl(profileId: string, appId: AppId): string | null {
    const view = this.views.get(viewKey(profileId, appId))
    if (!view || view.webContents.isDestroyed()) {
      return null
    }
    return view.webContents.getURL()
  }

  getWebContents(
    profileId: string,
    appId: AppId,
    options?: { deferLoad?: boolean }
  ): import('electron').WebContents | null {
    const view =
      this.views.get(viewKey(profileId, appId)) ?? this.getOrCreate(profileId, appId, options)
    if (view.webContents.isDestroyed()) {
      return null
    }
    return view.webContents
  }

  detectCardPartitionSlackTeam(projectId: string): { teamId: string; teamName: string } | null {
    return detectCardPartitionSlackTeam(projectId)
  }

  activate(
    profileId: string,
    appId: AppId,
    mainWindow: BrowserWindow,
    bounds: Rectangle,
    options?: { deferLoad?: boolean }
  ): void {
    const next = this.getOrCreate(profileId, appId, options)
    const key = viewKey(profileId, appId)
    this.lastBounds = bounds

    if (this.cardEmbedKey) {
      const cardView = this.views.get(this.cardEmbedKey)
      if (cardView && mainWindow.contentView.children.includes(cardView)) {
        mainWindow.contentView.removeChildView(cardView)
      }
      this.cardEmbedKey = null
      this.cardEmbedBounds = null
    }

    if (this.activeKey && this.activeKey !== key) {
      const prev = this.views.get(this.activeKey)
      if (prev && mainWindow.contentView.children.includes(prev)) {
        mainWindow.contentView.removeChildView(prev)
      }
      this.themeSampler.resetLastEmittedThemeKey()
    }

    this.activeKey = key

    if (this.embedHidden) {
      log.info('browser view activated (hidden for overlay)', { profileId, appId })
      return
    }

    if (!mainWindow.contentView.children.includes(next)) {
      mainWindow.contentView.addChildView(next)
    }
    next.setBounds(bounds)
    if (appId === 'teams') {
      void this.ensureTeamsAppLoaded(profileId)
    }
    this.noteActivity()
    log.info('browser view activated', { profileId, appId })
  }

  activateCustomLink(
    profileId: string,
    linkId: string,
    url: string,
    mainWindow: BrowserWindow,
    bounds: Rectangle
  ): void {
    this.customLinkManager.activateCustomLink(profileId, linkId, url, mainWindow, bounds)
  }

  reloadCustomLink(profileId: string, linkId: string): void {
    this.customLinkManager.reloadCustomLink(profileId, linkId)
  }

  destroyCustomLink(profileId: string, linkId: string, mainWindow?: BrowserWindow): void {
    this.customLinkManager.destroyCustomLink(profileId, linkId, mainWindow)
  }

  navigateCustomLink(profileId: string, linkId: string, direction: 'back' | 'forward'): void {
    this.customLinkManager.navigateCustomLink(profileId, linkId, direction)
  }

  activateSecondary(
    profileId: string,
    appId: AppId,
    mainWindow: BrowserWindow,
    bounds: Rectangle
  ): void {
    const next = this.getOrCreate(profileId, appId)
    const key = viewKey(profileId, appId)
    this.secondaryBounds = bounds
    if (this.secondaryKey && this.secondaryKey !== key && this.secondaryKey !== this.activeKey) {
      const prev = this.views.get(this.secondaryKey)
      if (prev) {
        mainWindow.contentView.removeChildView(prev)
      }
    }
    this.secondaryKey = key
    if (this.embedHidden) return
    if (this.activeKey === key) {
      return
    }
    if (!mainWindow.contentView.children.includes(next)) {
      mainWindow.contentView.addChildView(next)
    }
    next.setBounds(bounds)
    this.noteActivity()
  }

  clearSecondary(mainWindow: BrowserWindow): void {
    if (!this.secondaryKey) return
    if (this.secondaryKey !== this.activeKey) {
      const view = this.views.get(this.secondaryKey)
      if (view) {
        mainWindow.contentView.removeChildView(view)
      }
    }
    this.secondaryKey = null
    this.secondaryBounds = null
  }

  async activateCardSlackEmbed(
    profileId: string,
    teamId: string,
    mainWindow: BrowserWindow,
    bounds: Rectangle,
    appId: AppId = 'slack',
    projectId?: string
  ): Promise<void> {
    const key = projectId ? cardViewKey(projectId, appId) : viewKey(profileId, appId)
    const view = projectId ? this.getOrCreateCardView(projectId, appId) : this.getOrCreate(profileId, appId)

    if (projectId && profileId) {
      void syncGoogleSessionFromProfileToCard(profileId, projectId, appId).catch(() => undefined)
    }

    if (this.activeKey) {
      const activeView = this.views.get(this.activeKey)
      if (activeView && mainWindow.contentView.children.includes(activeView)) {
        mainWindow.contentView.removeChildView(activeView)
      }
    }

    if (this.cardEmbedKey && this.cardEmbedKey !== key) {
      const prevView = this.views.get(this.cardEmbedKey)
      if (prevView && mainWindow.contentView.children.includes(prevView)) {
        mainWindow.contentView.removeChildView(prevView)
      }
    }

    this.cardEmbedKey = key
    this.cardEmbedBounds = bounds

    this.embedHidden = false
    if (bounds.width > 0 && bounds.height > 0) {
      if (!mainWindow.contentView.children.includes(view)) {
        mainWindow.contentView.addChildView(view)
      }
      view.setBounds(bounds)
    } else {
      if (mainWindow.contentView.children.includes(view)) {
        mainWindow.contentView.removeChildView(view)
      }
    }

    let effectiveTeam = teamId
    if (appId === 'slack' && projectId) {
      const detected = this.detectCardPartitionSlackTeam(projectId)
      if (detected?.teamId) {
        effectiveTeam = detected.teamId
      }
    }

    await navigateCardEmbedApp(
      view,
      appId,
      effectiveTeam,
      profileId,
      projectId,
      (profId, app, input) => this.navigateToWorkspace(profId, app, input)
    )

    this.noteActivity()
    log.info('card live embed activated', { profileId, appId, teamId, bounds, projectId })
  }

  activateCardWebEmbed(
    projectId: string,
    profileId: string,
    linkId: string,
    url: string,
    mainWindow: BrowserWindow,
    bounds: Rectangle
  ): void {
    const key = `card:link:${projectId || profileId}:${linkId}`
    let view = this.views.get(key)
    if (!view || view.webContents.isDestroyed()) {
      view = createCardWebEmbedView(profileId, linkId, url)
      this.views.set(key, view)
    } else {
      const currentUrl = view.webContents.getURL()
      if (!currentUrl || currentUrl === 'about:blank') {
        void view.webContents.loadURL(url)
      }
    }

    if (this.activeKey) {
      const activeView = this.views.get(this.activeKey)
      if (activeView && mainWindow.contentView.children.includes(activeView)) {
        mainWindow.contentView.removeChildView(activeView)
      }
    }

    if (this.cardEmbedKey && this.cardEmbedKey !== key) {
      const prevView = this.views.get(this.cardEmbedKey)
      if (prevView && mainWindow.contentView.children.includes(prevView)) {
        mainWindow.contentView.removeChildView(prevView)
      }
    }

    this.cardEmbedKey = key
    this.cardEmbedBounds = bounds

    this.embedHidden = false
    if (bounds.width > 0 && bounds.height > 0) {
      if (!mainWindow.contentView.children.includes(view)) {
        mainWindow.contentView.addChildView(view)
      }
      view.setBounds(bounds)
    } else {
      if (mainWindow.contentView.children.includes(view)) {
        mainWindow.contentView.removeChildView(view)
      }
    }

    this.noteActivity()
    log.info('card web embed activated', { projectId, profileId, linkId, url, bounds })
  }

  reloadCardEmbed(): void {
    if (this.cardEmbedKey) {
      const view = this.views.get(this.cardEmbedKey)
      if (view && !view.webContents.isDestroyed()) {
        view.webContents.reload()
      }
    }
  }

  async isCardSessionAuthenticated(projectId: string, appId: AppId = 'slack'): Promise<boolean> {
    return checkCardSessionAuthenticated(
      projectId,
      appId,
      this.views.get(cardViewKey(projectId, appId))
    )
  }

  updateCardSlackEmbedBounds(mainWindow: BrowserWindow, bounds: Rectangle): void {
    this.cardEmbedBounds = bounds
    if (this.embedHidden || bounds.width <= 0 || bounds.height <= 0) {
      if (this.cardEmbedKey) {
        const view = this.views.get(this.cardEmbedKey)
        if (view && mainWindow.contentView.children.includes(view)) {
          mainWindow.contentView.removeChildView(view)
        }
      }
      return
    }
    if (this.cardEmbedKey) {
      const view = this.views.get(this.cardEmbedKey)
      if (view) {
        if (!mainWindow.contentView.children.includes(view)) {
          mainWindow.contentView.addChildView(view)
        }
        view.setBounds(bounds)
      }
    }
  }

  getCardEmbedBounds(): Rectangle | null {
    return this.cardEmbedBounds
  }

  isCardEmbedActive(): boolean {
    return Boolean(this.cardEmbedKey && this.cardEmbedBounds)
  }

  clearCardSlackEmbed(mainWindow: BrowserWindow, targetKey?: string): void {
    if (!this.cardEmbedKey) {
      if (targetKey) {
        const view = this.views.get(targetKey)
        if (view && mainWindow.contentView.children.includes(view)) {
          mainWindow.contentView.removeChildView(view)
        }
        if (this.activeKey === targetKey) {
          this.activeKey = null
        }
      }
      return
    }
    if (targetKey && this.cardEmbedKey !== targetKey) {
      log.info('card live slack embed clear ignored for outdated key', {
        targetKey,
        activeKey: this.cardEmbedKey
      })
      return
    }
    const view = this.views.get(this.cardEmbedKey)
    if (view && mainWindow.contentView.children.includes(view)) {
      mainWindow.contentView.removeChildView(view)
    }
    if (this.activeKey === this.cardEmbedKey) {
      this.activeKey = null
    }
    this.cardEmbedKey = null
    this.cardEmbedBounds = null
    log.info('card live slack embed cleared')
  }

  updateSplitBounds(
    mainWindow: BrowserWindow,
    primary: Rectangle,
    secondary: Rectangle | null
  ): void {
    this.lastBounds = primary
    this.secondaryBounds = secondary
    if (this.embedHidden) return
    if (this.activeKey) {
      const view = this.views.get(this.activeKey)
      if (view) {
        if (!mainWindow.contentView.children.includes(view)) {
          mainWindow.contentView.addChildView(view)
        }
        view.setBounds(primary)
      }
    }
    if (secondary && this.secondaryKey && this.secondaryKey !== this.activeKey) {
      const view = this.views.get(this.secondaryKey)
      if (view) {
        if (!mainWindow.contentView.children.includes(view)) {
          mainWindow.contentView.addChildView(view)
        }
        view.setBounds(secondary)
      }
    }
  }

  /**
   * Tear down inactive embeds to save RAM. Caller must ensure Chrome auth is not active.
   */
  destroyInactiveExcept(keepKeys: string[], mainWindow?: BrowserWindow): number {
    const keep = new Set(keepKeys.filter(Boolean))
    let removed = 0
    for (const key of [...this.views.keys()]) {
      if (keep.has(key)) continue
      const view = this.views.get(key)
      if (!view) continue
      if (mainWindow) {
        try {
          mainWindow.contentView.removeChildView(view)
        } catch {
          /* ignore */
        }
      }
      if (!view.webContents.isDestroyed()) {
        view.webContents.close()
      }
      this.views.delete(key)
      if (this.activeKey === key) this.activeKey = null
      if (this.secondaryKey === key) this.secondaryKey = null
      removed += 1
    }
    if (removed > 0) {
      log.info('destroyed inactive embeds', { removed, kept: [...keep] })
    }
    return removed
  }

  /** Detach any active embed without changing selection. */
  deactivate(mainWindow: BrowserWindow): void {
    if (!this.activeKey) {
      return
    }
    const view = this.views.get(this.activeKey)
    if (view) {
      mainWindow.contentView.removeChildView(view)
    }
    this.activeKey = null
  }

  updateBounds(mainWindow: BrowserWindow, bounds: Rectangle): void {
    this.lastBounds = bounds
    if (this.cardEmbedKey) {
      return
    }
    if (!this.activeKey || this.embedHidden) {
      return
    }
    const view = this.views.get(this.activeKey)
    if (!view) {
      return
    }
    if (!this.embedHidden) {
      if (!mainWindow.contentView.children.includes(view)) {
        mainWindow.contentView.addChildView(view)
      }
      view.setBounds(bounds)
    }
  }

  setEmbedVisible(mainWindow: BrowserWindow, visible: boolean): void {
    if (visible) {
      this.embedHidden = false
      if (this.cardEmbedKey && this.cardEmbedBounds) {
        const view = this.views.get(this.cardEmbedKey)
        if (view) {
          if (!mainWindow.contentView.children.includes(view)) {
            mainWindow.contentView.addChildView(view)
          }
          view.setBounds(this.cardEmbedBounds)
          return
        }
      }
      if (this.activeKey) {
        const view = this.views.get(this.activeKey)
        if (view) {
          if (!mainWindow.contentView.children.includes(view)) {
            mainWindow.contentView.addChildView(view)
          }
          if (this.lastBounds) view.setBounds(this.lastBounds)
        }
      }
      if (this.secondaryKey && this.secondaryKey !== this.activeKey) {
        const view = this.views.get(this.secondaryKey)
        if (view) {
          if (!mainWindow.contentView.children.includes(view)) {
            mainWindow.contentView.addChildView(view)
          }
          if (this.secondaryBounds) view.setBounds(this.secondaryBounds)
        }
      }
      return
    }

    this.embedHidden = true
    for (const child of [...mainWindow.contentView.children]) {
      try {
        mainWindow.contentView.removeChildView(child)
      } catch {
        // ignore
      }
    }
  }

  setAllZoomFactor(factor: number): void {
    const z = Math.min(2, Math.max(0.5, factor))
    for (const view of this.views.values()) {
      if (!view.webContents.isDestroyed()) {
        view.webContents.setZoomFactor(z)
      }
    }
  }

  destroy(profileId: string, mainWindow?: BrowserWindow): void {
    for (const appId of ['slack', 'teams', 'whatsapp'] as AppId[]) {
      const key = viewKey(profileId, appId)
      const view = this.views.get(key)
      if (!view) {
        continue
      }
      if (mainWindow && this.activeKey === key) {
        mainWindow.contentView.removeChildView(view)
        this.activeKey = null
      }
      if (!view.webContents.isDestroyed()) {
        view.webContents.close()
      }
      this.views.delete(key)
    }
    if (this.secondaryKey?.startsWith(`${profileId}:`)) {
      this.secondaryKey = null
    }
    const prefix = `${profileId}:link:`
    for (const key of [...this.views.keys()]) {
      if (key.startsWith(prefix)) {
        const view = this.views.get(key)
        if (mainWindow && this.activeKey === key && view) {
          mainWindow.contentView.removeChildView(view)
          this.activeKey = null
        }
        if (view && !view.webContents.isDestroyed()) {
          view.webContents.close()
        }
        this.views.delete(key)
      }
    }
    log.info('browser views destroyed for profile', { profileId })
  }

  destroyAll(mainWindow?: BrowserWindow): void {
    const profileIds = new Set(
      [...this.views.keys()].map((k) => k.split(':')[0]).filter(Boolean) as string[]
    )
    for (const profileId of profileIds) {
      this.destroy(profileId, mainWindow)
    }
  }
}
