import type { WebContentsView } from 'electron'
import type { AppId } from '../../shared/types'
import { log } from '../logging'
import {
  isTeamsSignedInUrl,
  normalizeTeamsOpenUrl,
  parseTeamIdFromSlackClientUrl,
  TEAMS_HOME_URL,
  WHATSAPP_WEB_URL
} from './session-partition'
import { canonicalizeTeamsWorkspaceId } from './discover-workspaces'
import {
  isSlackPlaceholderName,
  parseSlackClientPath,
  parseSlackTeamDomain,
  slackClientUrlForConversation
} from '../../shared/slack-url'
import type { CardWorkspaceSeenHandler, WorkspaceSeenHandler } from './browser-view-manager'

function safeHostname(urlString: string): string {
  try {
    return new URL(urlString).hostname
  } catch {
    return ''
  }
}

export function wireEmbedNavigation(profileId: string, appId: AppId, view: WebContentsView): void {
  view.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('msteams:')) {
      log.info('embed blocked msteams protocol; using Teams web', { profileId, appId })
      void view.webContents.loadURL(TEAMS_HOME_URL)
      return { action: 'deny' }
    }

    if (url.startsWith('slack://')) {
      try {
        const parsed = new URL(url)
        const teamParam = parsed.searchParams.get('team') || parsed.hostname
        if (teamParam && /^T[A-Z0-9]+$/i.test(teamParam)) {
          const dest = `https://app.slack.com/client/${teamParam}`
          log.info('embed converted slack protocol to in-place web client', { profileId, appId, dest })
          void view.webContents.loadURL(dest)
          return { action: 'deny' }
        }
      } catch {
        /* ignore */
      }
    }

    const host = safeHostname(url)
    const keepInEmbed =
      /(?:^|\.)slack\.com$/i.test(host) ||
      /(?:^|\.)google\.com$/i.test(host) ||
      /(?:^|\.)googleusercontent\.com$/i.test(host) ||
      /(?:^|\.)microsoft\.com$/i.test(host) ||
      /(?:^|\.)microsoftonline\.com$/i.test(host) ||
      /(?:^|\.)live\.com$/i.test(host) ||
      /(?:^|\.)office\.com$/i.test(host) ||
      /(?:^|\.)office365\.com$/i.test(host) ||
      /(?:^|\.)whatsapp\.com$/i.test(host) ||
      /(?:^|\.)wa\.me$/i.test(host) ||
      /(?:^|\.)facebook\.com$/i.test(host)

    if (keepInEmbed) {
      let target = appId === 'teams' ? normalizeTeamsOpenUrl(url) : url
      if (target.includes('slack.com/ssb/redirect') || target.includes('slack.com/signin/workspaces')) {
        const teamMatch = /[?&]team=(T[A-Z0-9]+)/i.exec(target)
        if (teamMatch && teamMatch[1]) {
          target = `https://app.slack.com/client/${teamMatch[1]}`
        }
      }
      log.info('embed popup redirected in-place', { profileId, appId, url: target })
      void view.webContents.loadURL(target)
    } else {
      log.info('embed popup blocked', { profileId, appId, url })
    }
    return { action: 'deny' }
  })
}

export interface WorkspaceObserverContext {
  getCardWorkspaceSeenHandler: () => CardWorkspaceSeenHandler | null
  getWorkspaceSeenHandler: () => WorkspaceSeenHandler | null
  isCardSessionAuthenticated: (projectId: string, appId: AppId) => Promise<boolean>
  getCurrentCardUrl: (projectId: string, appId: AppId) => string | null
  getCurrentUrl: (profileId: string, appId: AppId) => string | null
  getCurrentTeamId: (profileId: string, appId: AppId) => string | null
  readSlackContext: (profileId: string, projectId?: string) => Promise<{ workspaceName?: string | null; channelName?: string | null }>
  readPageTitle: (profileId: string, appId: AppId, projectId?: string) => Promise<string | null>
}

export class ViewWorkspaceObserver {
  private readonly captureWired = new Set<string>()
  private readonly captureDebounce = new Map<string, ReturnType<typeof setTimeout>>()

  constructor(private readonly ctx: WorkspaceObserverContext) {}

  wireCardPassiveCapture(projectId: string, appId: AppId, view: WebContentsView, key: string): void {
    if (this.captureWired.has(key)) {
      return
    }
    this.captureWired.add(key)
    wireEmbedNavigation(projectId, appId, view)

    const maybeCapture = (): void => {
      const prev = this.captureDebounce.get(key)
      if (prev) clearTimeout(prev)
      this.captureDebounce.set(
        key,
        setTimeout(() => {
          this.captureDebounce.delete(key)
          void this.emitCardWorkspaceSeen(projectId, appId)
        }, 900)
      )
    }
    view.webContents.on('did-navigate', maybeCapture)
    view.webContents.on('did-navigate-in-page', maybeCapture)
    view.webContents.on('did-finish-load', maybeCapture)
  }

  wirePassiveCapture(profileId: string, appId: AppId, view: WebContentsView, key: string): void {
    if (this.captureWired.has(key)) {
      return
    }
    this.captureWired.add(key)
    wireEmbedNavigation(profileId, appId, view)

    const maybeCapture = (): void => {
      const prev = this.captureDebounce.get(key)
      if (prev) clearTimeout(prev)
      this.captureDebounce.set(
        key,
        setTimeout(() => {
          this.captureDebounce.delete(key)
          void this.emitWorkspaceSeen(profileId, appId)
        }, 900)
      )
    }
    view.webContents.on('did-navigate', maybeCapture)
    view.webContents.on('did-navigate-in-page', maybeCapture)
    view.webContents.on('did-finish-load', maybeCapture)
  }

  async emitCardWorkspaceSeen(projectId: string, appId: AppId): Promise<void> {
    const handler = this.ctx.getCardWorkspaceSeenHandler()
    if (!handler) {
      return
    }
    if (appId === 'whatsapp') {
      const isAuth = await this.ctx.isCardSessionAuthenticated(projectId, 'whatsapp')
      if (!isAuth) {
        return
      }
      await handler(projectId, appId, {
        teamId: 'whatsapp-main',
        teamName: 'WhatsApp',
        openUrl: WHATSAPP_WEB_URL
      })
      return
    }
    const url = this.ctx.getCurrentCardUrl(projectId, appId)
    if (!url) {
      return
    }

    if (appId === 'slack') {
      const loc = parseSlackClientPath(url)
      const teamId = loc?.teamId
      if (!teamId) {
        return
      }
      const context = await this.ctx.readSlackContext('', projectId)
      const title = context.workspaceName || (await this.ctx.readPageTitle('', appId, projectId))
      const teamDomain = parseSlackTeamDomain(url) ?? undefined
      const looksLikeId = isSlackPlaceholderName(title)
      const teamName =
        (title && !looksLikeId ? title : null) || teamDomain || context.workspaceName || teamId
      const openUrl = slackClientUrlForConversation(teamId, loc.conversationId)
      await handler(projectId, appId, {
        teamId,
        teamName,
        openUrl,
        teamDomain,
        ...(context.channelName ? { lastChannelName: context.channelName } : {})
      })
      return
    }

    if (!isTeamsSignedInUrl(url)) {
      return
    }
    const title = await this.ctx.readPageTitle('', appId, projectId)
    const rawTeamId = parseTeamIdFromSlackClientUrl(url) || 'teams-home'
    const teamId = canonicalizeTeamsWorkspaceId(rawTeamId)
    const genericTitle =
      !title || /^(microsoft teams|teams|chat|teams org|organization|personal)$/i.test(title)
    const teamName =
      teamId === 'teams-home'
        ? 'Personal'
        : !genericTitle
          ? title
          : `Org ${teamId.replace(/^tenant-/i, '').slice(0, 8)}`
    await handler(projectId, appId, {
      teamId,
      teamName,
      openUrl: teamId === 'teams-home' ? TEAMS_HOME_URL : url.split('#')[0] || TEAMS_HOME_URL
    })
  }

  async emitWorkspaceSeen(profileId: string, appId: AppId): Promise<void> {
    const handler = this.ctx.getWorkspaceSeenHandler()
    if (!handler) {
      return
    }
    if (appId === 'whatsapp') {
      return
    }
    const url = this.ctx.getCurrentUrl(profileId, appId)
    if (!url) {
      return
    }

    if (appId === 'slack') {
      const loc = parseSlackClientPath(url)
      const teamId = loc?.teamId
      if (!teamId) {
        return
      }
      const context = await this.ctx.readSlackContext(profileId)
      const title = context.workspaceName || (await this.ctx.readPageTitle(profileId, appId))
      const teamDomain = parseSlackTeamDomain(url) ?? undefined
      const looksLikeId = isSlackPlaceholderName(title)
      const teamName =
        (title && !looksLikeId ? title : null) || teamDomain || context.workspaceName || teamId
      const openUrl = slackClientUrlForConversation(teamId, loc.conversationId)
      await handler(profileId, appId, {
        teamId,
        teamName,
        openUrl,
        teamDomain,
        ...(context.channelName ? { lastChannelName: context.channelName } : {})
      })
      return
    }

    if (!isTeamsSignedInUrl(url)) {
      return
    }
    const title = await this.ctx.readPageTitle(profileId, appId)
    const rawTeamId = this.ctx.getCurrentTeamId(profileId, appId) || 'teams-home'
    const teamId = canonicalizeTeamsWorkspaceId(rawTeamId)
    const genericTitle =
      !title || /^(microsoft teams|teams|chat|teams org|organization|personal)$/i.test(title)
    const teamName =
      teamId === 'teams-home'
        ? 'Personal'
        : !genericTitle
          ? title
          : `Org ${teamId.replace(/^tenant-/i, '').slice(0, 8)}`
    await handler(profileId, appId, {
      teamId,
      teamName,
      openUrl: teamId === 'teams-home' ? TEAMS_HOME_URL : url.split('#')[0] || TEAMS_HOME_URL
    })
  }
}
