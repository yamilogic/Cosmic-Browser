import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { AppSettings } from '../../shared/ipc-contract'
import { DEFAULT_APP_SETTINGS } from '../../shared/ipc-contract'
import type { AppId, Profile, ViewportBounds } from '../../shared/types'
import { APP_IDS } from '../../shared/types'
import { AuthChromePane, type AuthChromePhase } from './components/AuthChromePane'
import { AdminLoginOverlay } from './components/AdminLoginOverlay'
import { CommandPalette } from './components/CommandPalette'
import { LockOverlay } from './components/LockOverlay'
import { ProfileSidebar } from './components/ProfileSidebar'
import DashboardView from './components/dashboard/DashboardView'
import DashboardRail from './components/dashboard/DashboardRail'
import { CosmicWorkspaceView } from './components/dashboard/CosmicWorkspaceView'
import { useDashboardStore } from './hooks/useDashboard'
import ObserverView from './components/dashboard/ObserverView'
import { SlackViewport } from './components/SlackViewport'
import { PlatformSettingsPanel } from './components/dashboard/PlatformSettingsPanel'
import { AddPlatformPage } from './components/dashboard/AddPlatformPage'
import { AccountsManagementModal } from './components/dashboard/AccountsManagementModal'
import { DeleteConfirmNoticeModal, type ProfileDeleteTarget } from './components/dashboard/DeleteConfirmNoticeModal'
import { UnifiedSettingsModal, type SettingsTabKey } from './components/dashboard/UnifiedSettingsModal'
import { NewProfileModal } from './components/dashboard/NewProfileModal'
import { NewProjectModal } from './components/dashboard/NewProjectModal'
import { CardPickerModal } from './components/dashboard/CardPickerModal'
import { CardAddModal } from './components/dashboard/CardAddModal'
import type { DashboardProject, ProfileHub, ProjectSource } from '../../shared/dashboard-contract'
import { getBaseLayoutItems } from '../../shared/base-app-presets'
import type { Company } from '../../shared/company-contract'
import { OmniboxBar, type ProjectCardTabItem } from './components/browser/OmniboxBar'
import { StartPage } from './components/browser/StartPage'
import { CreateCardModal } from './components/cards/CreateCardModal'
import { UniversalApiMonitorDrawer } from './components/network/UniversalApiMonitorDrawer'
import { CompanyObservabilityView } from './components/observability/CompanyObservabilityView'
import { ProfileHubView } from './components/hubs/ProfileHubView'
import { DashboardSettingsHubView } from './components/hubs/DashboardSettingsHubView'
import { AgentPromptHubModal } from './components/hubs/AgentPromptHubModal'
import { AgentWorkingHubModal } from './components/hubs/AgentWorkingHubModal'
import { TabObservabilityHubModal } from './components/hubs/TabObservabilityHubModal'
import { ProjectSettingsHubModal } from './components/hubs/ProjectSettingsHubModal'
import type { AgentPromptConfig } from '../../shared/agent-audit-types'
import { XomniSidebarPanel } from './components/dashboard/XomniSidebarPanel'
import { RightTabActionSidebar } from './platforms/components/RightTabActionSidebar'
import { PlatformControlModal } from './platforms/components/PlatformControlModal'
import { sidebarToastFor } from './lib/sidebar-toast'
import { modKey } from './lib/shortcut-label'
import { useProfileStore } from './hooks/useProfiles'
import {
  applyAppBrandTheme,
  applyDocumentTheme,
  applySidebarDensity,
  applySidebarWidth,
  applyWorkspaceTheme,
  resetWorkspaceTheme
} from './lib/workspace-theme'

function viewportBounds(): ViewportBounds {
  const el = document.querySelector('[data-testid="slack-viewport"]')
  const rect = el?.getBoundingClientRect()
  if (rect && rect.width >= 40 && rect.height >= 40) {
    return {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height)
    }
  }
  const rail = document.querySelector('.sidebar-rail')
  const topbar = document.querySelector('.cosmic-topbar') || document.querySelector('.app-topbar')
  const railW = rail?.getBoundingClientRect().width ?? 300
  const topH = topbar?.getBoundingClientRect().height ?? 76
  const rightSidebar = document.querySelector('.right-tab-action-sidebar')
  const rightW = rightSidebar?.getBoundingClientRect().width ?? 0
  return {
    x: Math.round(railW),
    y: Math.round(topH),
    width: Math.max(40, Math.round(window.innerWidth - railW - rightW)),
    height: Math.max(40, Math.round(window.innerHeight - topH))
  }
}

function splitBounds(): { primary: ViewportBounds; secondary: ViewportBounds } {
  const full = viewportBounds()
  const half = Math.floor(full.width / 2)
  return {
    primary: { ...full, width: half },
    secondary: { ...full, x: full.x + half, width: full.width - half }
  }
}

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })
}

function App(): React.JSX.Element {
  const [email, setEmail] = useState('')
  const [localAuthPhase, setLocalAuthPhase] = useState<'google' | 'slack' | null>(null)
  const [statusLine, setStatusLine] = useState(
    'Enter Google email → Continue. Slack / Teams / WhatsApp open from the sidebar.'
  )
  const [cmdkOpen, setCmdkOpen] = useState(false)
  const [showObserverView, setShowObserverView] = useState(false)
  const [sidebarDeleteTarget, setSidebarDeleteTarget] = useState<ProfileDeleteTarget | null>(null)
  const [unifiedSettingsOpen, setUnifiedSettingsOpen] = useState(false)
  const [unifiedSettingsTab, setUnifiedSettingsTab] = useState<SettingsTabKey>('general')
  const [platformSettings, setPlatformSettings] = useState<{
    profileId: string
    appId: AppId
  } | null>(null)
  const [addPlatformOpen, setAddPlatformOpen] = useState(false)
  const [newProfileModalOpen, setNewProfileModalOpen] = useState(false)
  const [initialNewProfileEmail, setInitialNewProfileEmail] = useState<string | null>(null)
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false)
  const [accountsModalOpen, setAccountsModalOpen] = useState(false)
  const [cardPickerOpen, setCardPickerOpen] = useState(false)
  const [cardAddProject, setCardAddProject] = useState<DashboardProject | null>(null)
  const [activeCustomLinkId, setActiveCustomLinkId] = useState<string | null>(null)
  const [controlModalSource, setControlModalSource] = useState<ProjectSource | null>(null)
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS)
  const [locked, setLocked] = useState(false)
  const [unlocking, setUnlocking] = useState(false)
  const [adminReady, setAdminReady] = useState(false)
  const [adminAuthenticated, setAdminAuthenticated] = useState(false)
  const [adminConfigured, setAdminConfigured] = useState(true)
  const [adminEnvPathHint, setAdminEnvPathHint] = useState(
    '~/Library/Application Support/slack-dashboard/.env'
  )
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({})
  const [toast, setToastState] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(
    () => localStorage.getItem('onboardingDone') !== '1'
  )
  const [splitSecondary, setSplitSecondary] = useState<{
    profileId: string
    appId: AppId
  } | null>(null)
  const lastAppByProfile = useRef<Record<string, AppId>>({})
  const sidebarCollapsedRef = useRef(settings.sidebarCollapsed)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Cosmic Browser Top Omnibox, Scope, and Drawer States
  const [companies, setCompanies] = useState<Company[]>([])
  const [activeCompany, setActiveCompany] = useState<Company | null>(null)
  const [topbarMode, setTopbarMode] = useState<'card' | 'browser'>('card')
  const [sidebarPanelMode, setSidebarPanelMode] = useState<'projects' | 'xomni'>('projects')
  const [isNewTab, setIsNewTab] = useState(false)
  const [browserUrl, setBrowserUrl] = useState('')
  const [tabs, setTabs] = useState<Array<{ id: string; title: string; url: string }>>([
    { id: 'tab_start', title: 'New Tab', url: '' }
  ])
  const [activeTabId, setActiveTabId] = useState('tab_start')
  const [showCompanyObservability, setShowCompanyObservability] = useState(false)
  const [showDashboardSettingsHub, setShowDashboardSettingsHub] = useState(false)
  const [showProjectSettingsModal, setShowProjectSettingsModal] = useState(false)
  const [showAgentPromptHub, setShowAgentPromptHub] = useState(false)
  const [showAgentWorkingHub, setShowAgentWorkingHub] = useState(false)
  const [tabObservabilityOpen, setTabObservabilityOpen] = useState(false)
  const [tabObservabilityTab, setTabObservabilityTab] = useState<'apis' | 'storage' | 'security'>('apis')
  const [observabilityScope, setObservabilityScope] = useState<'tab' | 'project'>('project')
  const [activeHub, setActiveHub] = useState<ProfileHub | null>(null)
  const [createCardModalOpen, setCreateCardModalOpen] = useState(false)
  const [apiDrawerState, setApiDrawerState] = useState<{
    isOpen: boolean
    tab: 'apis' | 'logs' | 'auth'
    partitionKey?: string
  }>({ isOpen: false, tab: 'apis' })

  const {
    profiles,
    activeProfileId,
    activeAppId,
    selectedTeamId,
    error,
    loadProfiles,
    createProfile,
    deleteProfile,
    clearStuckAuth,
    activateProfile,
    selectApp,
    startAppLogin,
    startGoogleAuth,
    openWorkspace,
    pinFromAvailable,
    unpinWorkspace,
    applyProfileUpdate,
    applySessionStatus,
    clearError
  } = useProfileStore(
    useShallow((s) => ({
      profiles: s.profiles,
      activeProfileId: s.activeProfileId,
      activeAppId: s.activeAppId,
      selectedTeamId: s.selectedTeamId,
      error: s.error,
      loadProfiles: s.loadProfiles,
      createProfile: s.createProfile,
      deleteProfile: s.deleteProfile,
      clearStuckAuth: s.clearStuckAuth,
      activateProfile: s.activateProfile,
      selectApp: s.selectApp,
      startAppLogin: s.startAppLogin,
      startGoogleAuth: s.startGoogleAuth,
      openWorkspace: s.openWorkspace,
      pinFromAvailable: s.pinFromAvailable,
      unpinWorkspace: s.unpinWorkspace,
      applyProfileUpdate: s.applyProfileUpdate,
      applySessionStatus: s.applySessionStatus,
      clearError: s.clearError
    }))
  )

  const refreshSettings = useCallback(async () => {
    const s = await window.api.app.getSettings()
    setSettings(s)
    applyDocumentTheme(s.theme)
    applySidebarDensity(s.sidebarDensity)
    applySidebarWidth(s.sidebarWidth)
  }, [])

  useEffect(() => {
    void window.api.app
      .adminStatus()
      .then((status) => {
        setAdminConfigured(status.configured)
        setAdminAuthenticated(status.authenticated)
        if (status.envPathHint) setAdminEnvPathHint(status.envPathHint)
        setAdminReady(true)
      })
      .catch((err) => {
        console.error('Failed to get admin status', err)
        setAdminReady(true)
      })
  }, [])

  useEffect(() => {
    if (!adminAuthenticated) return
    void (async () => {
      await clearStuckAuth()
      await loadProfiles()
      await refreshSettings()
    })()
  }, [adminAuthenticated, loadProfiles, clearStuckAuth, refreshSettings])

  useEffect(() => {
    void window.api?.company?.list?.().then((list) => {
      if (list && list.length > 0) {
        setCompanies(list)
        setActiveCompany(list[0])
      }
    }).catch(() => {})
  }, [])

  useEffect(() => {
    return window.api?.network?.onOpenDrawer?.(({ partitionKey, tab }) => {
      setApiDrawerState({ isOpen: true, tab, partitionKey })
    })
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = (): void => {
      if (settings.theme === 'system') applyDocumentTheme('system')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [settings.theme])

  useEffect(() => {
    return window.api.profiles.onSessionStatusChanged(({ profileId, appId, sessionStatus }) => {
      applySessionStatus(profileId, appId, sessionStatus)
    })
  }, [applySessionStatus])

  useEffect(() => {
    return window.api.profiles.onProfileUpdated((profile) => {
      applyProfileUpdate(profile)
    })
  }, [applyProfileUpdate])

  useEffect(() => {
    return window.api.profiles.onWorkspaceThemeChanged((payload) => {
      applyWorkspaceTheme(payload)
    })
  }, [])

  useEffect(() => {
    return window.api.profiles.onAuthProgress((message) => {
      if (message.startsWith('open-profile:')) {
        const id = message.slice('open-profile:'.length)
        void activateProfile(id, viewportBounds())
        return
      }
      if (message.startsWith('open-app:')) {
        const parts = message.split(':')
        const profileId = parts[1]
        const appId = parts[2] as AppId
        if (profileId && APP_IDS.includes(appId)) {
          lastAppByProfile.current[profileId] = appId
          void selectApp(profileId, appId, viewportBounds())
        }
        return
      }
      setStatusLine(message)
    })
  }, [activateProfile, selectApp])

  useEffect(() => {
    return window.api.profiles.onUnreadCountsChanged((counts) => {
      setUnreadCounts(counts)
    })
  }, [])

  useEffect(() => {
    return window.api.app.onLockStateChanged((next) => {
      setLocked(next)
    })
  }, [])

  useEffect(() => {
    sidebarCollapsedRef.current = settings.sidebarCollapsed
  }, [settings.sidebarCollapsed])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const showToast = useCallback((message: string | null, ms = 4500): void => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
    setToastState(message)
    if (message) {
      void window.api?.logs?.logAction('ui', 'info', `Notification: ${message}`)
      toastTimerRef.current = setTimeout(() => {
        toastTimerRef.current = null
        setToastState(null)
      }, ms)
    }
  }, [])

  const setToast = showToast

  useEffect(() => {
    return window.api.app.onToast((message) => showToast(message))
  }, [showToast])

  useEffect(() => {
    return window.api.app.onSettingsChanged((next) => {
      setSettings(next)
      applyDocumentTheme(next.theme)
      applySidebarDensity(next.sidebarDensity)
      applySidebarWidth(next.sidebarWidth)
      window.dispatchEvent(new CustomEvent('orbit:settings-changed', { detail: next }))
    })
  }, [])

  useEffect(() => {
    if (!window.api?.dashboard?.onSnapshotChanged) return
    const offSnapshot = window.api.dashboard.onSnapshotChanged((nextSnapshot) => {
      useDashboardStore.getState().applySnapshot(nextSnapshot)
    })
    const offProgress = window.api.dashboard.onSyncProgress?.((payload) => {
      useDashboardStore.getState().applyProgress?.(payload)
      if (payload.phase === 'complete' || payload.phase === 'error') {
        window.setTimeout(() => {
          void useDashboardStore.getState().loadSnapshot().catch(() => {})
        }, 250)
      }
    })
    return () => {
      offSnapshot()
      offProgress?.()
    }
  }, [])

  useEffect(() => {
    return window.api.profiles.onDeepLink(({ profileId, appId, teamId }) => {
      void (async () => {
        await activateProfile(profileId, viewportBounds())
        if (appId && APP_IDS.includes(appId)) {
          await selectApp(profileId, appId, viewportBounds())
          if (teamId) {
            await openWorkspace(profileId, appId, teamId, viewportBounds())
          }
        }
      })()
    })
  }, [activateProfile, selectApp, openWorkspace])

  useEffect(() => {
    let lastSent = 0
    const bump = (): void => {
      const now = Date.now()
      if (now - lastSent < 2500) return
      lastSent = now
      void window.api.app.reportActivity()
    }
    window.addEventListener('pointerdown', bump)
    window.addEventListener('keydown', bump)
    return () => {
      window.removeEventListener('pointerdown', bump)
      window.removeEventListener('keydown', bump)
    }
  }, [])

  useEffect(() => {
    if (!activeAppId) {
      resetWorkspaceTheme()
      return
    }
    applyAppBrandTheme(activeAppId)
  }, [activeAppId])

  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? null
  const googleSigningIn = activeProfile?.googleAuthStatus === 'signing-in'
  const slackSigningIn = activeProfile?.apps.slack.sessionStatus === 'signing-in-slack'
  const whatsappSigningIn = activeProfile?.apps.whatsapp.sessionStatus === 'signing-in'

  const authPhase: AuthChromePhase | null = googleSigningIn
    ? 'google'
    : slackSigningIn
      ? 'slack'
      : localAuthPhase

  const browserAuthBusy = authPhase === 'google' || authPhase === 'slack'
  const cosmicLevel1 = useDashboardStore((s) => s.cosmicLevel1)
  const cosmicSelectedCardId = useDashboardStore((s) => s.cosmicSelectedCardId)

  useEffect(() => {
    if (cosmicSelectedCardId) {
      setTopbarMode('card')
    }
  }, [cosmicSelectedCardId])
  const snapshot = useDashboardStore((s) => s.snapshot)
  const commandPaletteProjects = useMemo(() => {
    if (!snapshot?.projects) return []
    return snapshot.projects
      .map((p) => {
        const proj = (p as any).project ?? p
        if (!proj || !proj.id) return null
        return {
          id: String(proj.id),
          name: String(proj.name || 'Untitled Project'),
          clientName: proj.clientName ? String(proj.clientName) : undefined
        }
      })
      .filter(Boolean) as Array<{ id: string; name: string; clientName?: string }>
  }, [snapshot])
  const isCosmicActive = settings.sidebarLook === 'new-cosmic'
  const isMinimalActive = settings.sidebarLook === 'minimal'
  const isBasicActive = settings.sidebarLook === 'basic'
  const isCosmicOrMinimal = isCosmicActive || isMinimalActive || isBasicActive
  const showCosmicCard = Boolean(isCosmicOrMinimal && cosmicSelectedCardId && !browserAuthBusy)
  const dashboardOpen = useDashboardStore((s) => s.dashboardOpen)
  const closeDashboard = useDashboardStore((s) => s.closeDashboard)
  const isCosmicProfileActive = Boolean(
    isCosmicActive && cosmicLevel1 && cosmicLevel1 !== 'all' && cosmicLevel1 !== 'global'
  )
  const showDashboard =
    Boolean(
      (dashboardOpen ||
        (isCosmicOrMinimal &&
          !cosmicSelectedCardId &&
          (cosmicLevel1 === 'all' ||
            cosmicLevel1 === 'global' ||
            isMinimalActive ||
            isBasicActive ||
            isCosmicProfileActive))) &&
      !browserAuthBusy &&
      !showCosmicCard
    )
  const basicActiveTab = useDashboardStore((s) => s.basicActiveTab)
  const splitMode = useDashboardStore((s) => s.splitMode)
  const rightControlSidebarOpen = useDashboardStore((s) => s.rightControlSidebarOpen)
  const setRightControlSidebarOpen = useDashboardStore((s) => s.setRightControlSidebarOpen)
  const activeCardProject = useMemo(() => {
    if (!snapshot || !cosmicSelectedCardId) return null
    const found = (snapshot.projects.find((p) => p.project.id === cosmicSelectedCardId)?.project ?? null) as DashboardProject | null
    if (!found) return null
    if (activeCompany) {
      const firstCompanyId = companies[0]?.id
      if (found.companyId ? found.companyId !== activeCompany.id : activeCompany.id !== firstCompanyId) {
        return null
      }
    }
    return found
  }, [snapshot, cosmicSelectedCardId, activeCompany, companies])

  const resolvedActiveCardProject = useMemo(() => {
    if (activeCardProject) return activeCardProject
    if (snapshot?.projects && snapshot.projects.length > 0) {
      return (snapshot.projects[0].project as DashboardProject) || null
    }
    return null
  }, [activeCardProject, snapshot?.projects])

  const activePlatformSource = useMemo<ProjectSource | null>(() => {
    const card = resolvedActiveCardProject
    if (!card?.sources || card.sources.length === 0) return null
    const platform =
      basicActiveTab === 'slack'
        ? 'slack'
        : basicActiveTab === 'teams' || basicActiveTab === 'c:teams'
          ? 'teams'
          : basicActiveTab === 'whatsapp' || basicActiveTab === 'c:whatsapp'
            ? 'whatsapp'
            : null
    if (platform) {
      const match = card.sources.find((s) => s.platform === platform)
      return match || null
    }
    return card.sources[0] || null
  }, [resolvedActiveCardProject, basicActiveTab])

  const handleOpenPlatformControl = useCallback(() => {
    if (activePlatformSource) {
      void window.api?.profiles?.setEmbedVisible?.(false)
      setControlModalSource(activePlatformSource)
    } else {
      setRightControlSidebarOpen((prev) => !prev)
    }
  }, [activePlatformSource, setRightControlSidebarOpen])

  const activePlatformControl = useMemo(() => {
    if (topbarMode === 'card' && activeCardProject) {
      if (basicActiveTab === 'slack') {
        return {
          platform: 'slack',
          label: 'Slack Control',
          onClick: handleOpenPlatformControl
        }
      }
      if (basicActiveTab === 'teams' || basicActiveTab === 'c:teams') {
        return {
          platform: 'teams',
          label: 'Teams Control',
          onClick: handleOpenPlatformControl
        }
      }
      if (basicActiveTab === 'whatsapp' || basicActiveTab === 'c:whatsapp') {
        return {
          platform: 'whatsapp',
          label: 'WhatsApp Control',
          onClick: handleOpenPlatformControl
        }
      }
    }
    if (topbarMode === 'browser') {
      const activeTab = tabs.find((t) => t.id === activeTabId)
      const url = activeTab?.url || ''
      if (url.includes('app.slack.com') || url.includes('slack.com')) {
        return {
          platform: 'slack',
          label: 'Slack Control',
          onClick: handleOpenPlatformControl
        }
      }
      if (url.includes('teams.microsoft.com') || url.includes('teams.live.com')) {
        return {
          platform: 'teams',
          label: 'Teams Control',
          onClick: handleOpenPlatformControl
        }
      }
      if (url.includes('web.whatsapp.com')) {
        return {
          platform: 'whatsapp',
          label: 'WhatsApp Control',
          onClick: handleOpenPlatformControl
        }
      }
    }
    return null
  }, [topbarMode, activeCardProject, basicActiveTab, tabs, activeTabId, handleOpenPlatformControl])

  const projectCardTabs = useMemo<ProjectCardTabItem[]>(() => {
    if (!activeCardProject) return []

    const tabsList: ProjectCardTabItem[] = []
    const isBasicLook = settings.sidebarLook === 'basic'
    const appLayout = settings.baseAppLayout ?? 'standard'
    const showAi = !isBasicLook || appLayout !== 'none'

    // 1. Dashboard Tab
    tabsList.push({
      id: 'dashboard',
      title: 'Dashboard',
      icon: '▦',
      isActive: topbarMode === 'card' && (!basicActiveTab || basicActiveTab === 'dashboard'),
      onClick: () => {
        setTopbarMode('card')
        setIsNewTab(false)
        setShowCompanyObservability(false)
        setActiveHub(null)
        void window.api?.profiles?.setEmbedVisible?.(false)
        void window.api?.profiles?.clearCardSlackEmbed?.()
        useDashboardStore.getState().setBasicNavigation(activeCardProject.id, 'dashboard')
      }
    })

    // 2. Talk to Project AI Tab
    if (showAi) {
      tabsList.push({
        id: 'ai',
        title: 'Talk to Project AI',
        icon: '🤖',
        isActive: topbarMode === 'card' && (basicActiveTab === 'ai' || basicActiveTab === 'xomni'),
        onClick: () => {
          setTopbarMode('card')
          setIsNewTab(false)
          setShowCompanyObservability(false)
          setActiveHub(null)
          setSidebarPanelMode('projects')
          void window.api?.profiles?.setEmbedVisible?.(false)
          void window.api?.profiles?.clearCardSlackEmbed?.()
          useDashboardStore.getState().setBasicNavigation(activeCardProject.id, 'xomni')
        }
      })
    }

    // 3. Base Layout Presets (Driven by Global Settings: Option 0 none, Option 1 standard, Option 2 extended, Option 3 full)
    const basePresets = getBaseLayoutItems(appLayout)
    const handledAppIds = new Set<string>()

    basePresets.forEach((preset) => {
      if (preset.type === 'app' && preset.appId) {
        handledAppIds.add(preset.appId)
        const appId = preset.appId
        const icon = appId === 'slack' ? '💬' : appId === 'teams' ? '👥' : '🟢'
        const isActive =
          topbarMode === 'card' &&
          (basicActiveTab === appId ||
            basicActiveTab === `c:${appId}` ||
            basicActiveTab?.startsWith(`c:${appId}`))

        tabsList.push({
          id: appId,
          title: preset.name,
          icon,
          isActive,
          onClick: () => {
            setTopbarMode('card')
            setIsNewTab(false)
            setShowCompanyObservability(false)
            setActiveHub(null)
            void window.api?.profiles?.setEmbedVisible?.(true)
            useDashboardStore.getState().setBasicNavigation(activeCardProject.id, appId)
          }
        })
      } else if (preset.type === 'link') {
        const tabKey = `c:preset:${preset.id}`
        const isActive = topbarMode === 'card' && basicActiveTab === tabKey

        tabsList.push({
          id: tabKey,
          title: preset.name,
          icon: preset.icon || '🌐',
          isActive,
          onClick: () => {
            setTopbarMode('card')
            setIsNewTab(false)
            setShowCompanyObservability(false)
            setActiveHub(null)
            void window.api?.profiles?.setEmbedVisible?.(true)
            useDashboardStore.getState().setBasicNavigation(activeCardProject.id, tabKey)
          }
        })
      }
    })

    // 4. Any card sources not already in base presets (e.g. explicitly added platform sources)
    ;(activeCardProject.sources ?? []).forEach((src) => {
      if (!src.platform || handledAppIds.has(src.platform)) return
      handledAppIds.add(src.platform)
      const appId = src.platform
      const icon = appId === 'slack' ? '💬' : appId === 'teams' ? '👥' : appId === 'whatsapp' ? '🟢' : '🔌'
      const name = src.workspaceName || (appId.charAt(0).toUpperCase() + appId.slice(1))
      const isActive =
        topbarMode === 'card' &&
        (basicActiveTab === appId ||
          basicActiveTab === `c:${appId}` ||
          basicActiveTab?.startsWith(`c:${appId}`))

      tabsList.push({
        id: appId,
        title: name,
        icon,
        isActive,
        onClick: () => {
          setTopbarMode('card')
          setIsNewTab(false)
          setShowCompanyObservability(false)
          setActiveHub(null)
          void window.api?.profiles?.setEmbedVisible?.(true)
          useDashboardStore.getState().setBasicNavigation(activeCardProject.id, appId)
        }
      })
    })

    // 5. Custom Websites / Links attached to card/profile (freely removable by user)
    const cardProfile = profiles.find((p) => p.id === activeCardProject.profileId) ?? profiles[0]
    const customLinks = cardProfile?.customLinks ?? []
    customLinks.forEach((link) => {
      const tabKey = `c:link:${link.id}`
      tabsList.push({
        id: tabKey,
        title: link.name,
        icon: '🌐',
        isActive: topbarMode === 'card' && basicActiveTab === tabKey,
        onClick: () => {
          setTopbarMode('card')
          setIsNewTab(false)
          setShowCompanyObservability(false)
          setActiveHub(null)
          void window.api?.profiles?.setEmbedVisible?.(true)
          useDashboardStore.getState().setBasicNavigation(activeCardProject.id, tabKey)
        }
      })
    })

    return tabsList
  }, [activeCardProject, topbarMode, basicActiveTab, profiles, settings.sidebarLook, settings.baseAppLayout])

  const cardSettingsTab = useMemo<ProjectCardTabItem | null>(() => {
    if (!activeCardProject) return null
    return {
      id: 'settings',
      title: 'Settings',
      icon: '⚙️',
      isActive: topbarMode === 'card' && basicActiveTab === 'settings',
      onClick: () => {
        setTopbarMode('card')
        setIsNewTab(false)
        setShowCompanyObservability(false)
        setActiveHub(null)
        void window.api?.profiles?.setEmbedVisible?.(false)
        void window.api?.profiles?.clearCardSlackEmbed?.()
        useDashboardStore.getState().setBasicNavigation(activeCardProject.id, 'settings')
      }
    }
  }, [activeCardProject, topbarMode, basicActiveTab])
  const wizardOpen = useDashboardStore((s) => s.wizardOpenFor) != null
  const splitOn =
    settings.splitViewEnabled && Boolean(splitSecondary) && !browserAuthBusy && !locked
  // Keep embed mounted for WhatsApp QR even while status is signing-in / not yet linked.
  // Hide native WebContentsViews while HTML overlays (settings / cmdk / onboarding / modals) are open
  // — otherwise they paint above the renderer and block the modal.
  const companyProfiles = useMemo(() => {
    if (!activeCompany) return profiles
    const firstCompanyId = companies[0]?.id
    return profiles.filter((p) => {
      if (p.companyId) return p.companyId === activeCompany.id
      return activeCompany.id === firstCompanyId
    })
  }, [profiles, activeCompany, companies])

  const projectsList: DashboardProject[] = useMemo(() => {
    if (!snapshot?.projects) return []
    const all = snapshot.projects.map((p) => ((p as any).project ?? p) as DashboardProject)
    if (!activeCompany) return all
    const firstCompanyId = companies[0]?.id
    return all.filter((p) => {
      if (p.companyId) return p.companyId === activeCompany.id
      return activeCompany.id === firstCompanyId
    })
  }, [snapshot, activeCompany, companies])

  const handleRenameProject = useCallback(async (projectId: string, newName: string) => {
    const proj = projectsList.find((p) => p.id === projectId)
    if (proj) {
      await useDashboardStore.getState().upsertProject({ ...proj, name: newName })
    }
  }, [projectsList])

  const pinnedProjects = useMemo(() => {
    const order = snapshot?.pinnedOrder ?? []
    if (!order.length || !snapshot?.projects) return []
    return order
      .map((id) => snapshot.projects.find((p) => p.project.id === id)?.project)
      .filter((p): p is DashboardProject => Boolean(p))
  }, [snapshot?.pinnedOrder, snapshot?.projects])

  const allProjectsList = useMemo<DashboardProject[]>(() => {
    if (!snapshot?.projects) return []
    return snapshot.projects
      .filter(
        (p) =>
          p.project.workflowStatus !== 'completed' &&
          p.project.workflowStatus !== 'removed' &&
          !p.project.hiddenInSidebar
      )
      .map((p) => p.project)
  }, [snapshot])

  const handleSelectProjectFromNavbar = useCallback(
    (projectId: string) => {
      setTopbarMode('card')
      setIsNewTab(false)
      setShowCompanyObservability(false)
      setActiveHub(null)
      const project = snapshot?.projects.find((p) => p.project.id === projectId)?.project
      const targetProfileId = project?.profileId || activeProfileId || 'default'
      useDashboardStore.getState().setCosmicNavigation(targetProfileId, projectId)
      useDashboardStore.getState().setBasicNavigation(projectId, 'dashboard')
      useProfileStore.getState().clearActiveApp()
      void window.api?.profiles?.setEmbedVisible?.(false)
      void window.api?.profiles?.clearCardSlackEmbed?.()
    },
    [snapshot, activeProfileId]
  )

  const handleCreateCompany = useCallback(
    async (name: string): Promise<void> => {
      try {
        const created = await window.api.company.create(name)
        setCompanies((prev) => [...prev, created])
        setActiveCompany(created)
        setToast(`Company "${name}" created.`)
      } catch (err: any) {
        setToast(`Failed to create company: ${err.message || String(err)}`)
      }
    },
    [setToast]
  )

  const handleNewTab = useCallback(() => {
    const newId = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    setTabs((prev) => [...prev, { id: newId, title: 'New Tab', url: '' }])
    setActiveTabId(newId)
    setActiveCustomLinkId(null)
    setTopbarMode('browser')
    setIsNewTab(true)
    setBrowserUrl('')
    setShowCompanyObservability(false)
    setActiveHub(null)
    void window.api?.profiles?.setEmbedVisible?.(false)
    void window.api?.profiles?.clearCardSlackEmbed?.()
  }, [])

  const handleSelectPinnedProject = useCallback((projectId: string) => {
    setTopbarMode('card')
    setIsNewTab(false)
    setShowCompanyObservability(false)
    setActiveHub(null)
    void window.api?.profiles?.setEmbedVisible?.(false)
    void window.api?.profiles?.clearCardSlackEmbed?.()
    useDashboardStore.getState().setCosmicNavigation('all', projectId)
    useDashboardStore.getState().setBasicNavigation(projectId, 'slack')
  }, [])

  const handleCloseTab = useCallback((id: string) => {
    const targetProfileId = activeProfileId || profiles[0]?.id || 'default'
    void window.api?.profiles?.destroyCustomLink?.(targetProfileId, id)
    setTabs((prev) => {
      const filtered = prev.filter((t) => t.id !== id)
      if (filtered.length === 0) {
        const fallbackId = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
        setActiveTabId(fallbackId)
        setActiveCustomLinkId(null)
        setTopbarMode('browser')
        setIsNewTab(true)
        setBrowserUrl('')
        void window.api?.profiles?.setEmbedVisible?.(false)
        void window.api?.profiles?.clearCardSlackEmbed?.()
        return [{ id: fallbackId, title: 'New Tab', url: '' }]
      }
      return filtered
    })
    setActiveTabId((currentActive) => {
      if (currentActive === id) {
        const remaining = tabs.filter((t) => t.id !== id)
        const nextTab = remaining[remaining.length - 1]
        if (nextTab) {
          if (!nextTab.url) {
            setIsNewTab(true)
            setBrowserUrl('')
            setActiveCustomLinkId(null)
            void window.api?.profiles?.setEmbedVisible?.(false)
            void window.api?.profiles?.clearCardSlackEmbed?.()
          } else {
            setIsNewTab(false)
            setBrowserUrl(nextTab.url)
            const bounds = viewportBounds()
            void window.api?.profiles?.setEmbedVisible?.(true)
            void window.api.profiles.activateCustomLink(targetProfileId, nextTab.id, nextTab.url, bounds)
            setActiveCustomLinkId(nextTab.id)
          }
          return nextTab.id
        }
        return 'tab_start'
      }
      return currentActive
    })
  }, [tabs, activeProfileId, profiles])

  const handleSelectTab = useCallback((id: string) => {
    setActiveTabId(id)
    setTopbarMode('browser')
    setShowCompanyObservability(false)
    setActiveHub(null)
    const tab = tabs.find((t) => t.id === id)
    if (tab) {
      if (!tab.url) {
        setIsNewTab(true)
        setBrowserUrl('')
        setActiveCustomLinkId(null)
        void window.api?.profiles?.setEmbedVisible?.(false)
        void window.api?.profiles?.clearCardSlackEmbed?.()
      } else {
        setIsNewTab(false)
        setBrowserUrl(tab.url)
        const targetProfileId = activeProfileId || profiles[0]?.id || 'default'
        const linkId = tab.id
        const bounds = viewportBounds()
        void window.api?.profiles?.setEmbedVisible?.(true)
        void window.api.profiles.activateCustomLink(targetProfileId, linkId, tab.url, bounds)
        setActiveCustomLinkId(linkId)
        useProfileStore.setState({ activeProfileId: targetProfileId, activeAppId: null })
      }
    }
  }, [tabs, activeProfileId, profiles])

  const handleOmniboxNavigate = useCallback(
    (url: string) => {
      if (!url) {
        setIsNewTab(true)
        setTopbarMode('browser')
        setShowCompanyObservability(false)
        setActiveHub(null)
        setTabs((prev) =>
          prev.map((t) => (t.id === activeTabId ? { ...t, url: '', title: 'New Tab' } : t))
        )
        void window.api?.profiles?.setEmbedVisible?.(false)
        void window.api?.profiles?.clearCardSlackEmbed?.()
        return
      }

      if (url.startsWith('cosmic://')) {
        const path = url.replace('cosmic://', '').toLowerCase()
        if (path.startsWith('dashboard')) {
          setTopbarMode('card')
          setIsNewTab(false)
          setShowCompanyObservability(false)
          setActiveHub(null)
          void window.api?.profiles?.setEmbedVisible?.(false)
          void window.api?.profiles?.clearCardSlackEmbed?.()
          if (activeCardProject) {
            useDashboardStore.getState().setBasicNavigation(activeCardProject.id, 'dashboard')
          } else {
            useDashboardStore.getState().openDashboard()
          }
          return
        }
        if (path.startsWith('xomni') || path.startsWith('agent') || path.startsWith('ai')) {
          setTopbarMode('card')
          setIsNewTab(false)
          setShowCompanyObservability(false)
          setActiveHub(null)
          void window.api?.profiles?.setEmbedVisible?.(false)
          void window.api?.profiles?.clearCardSlackEmbed?.()
          if (activeCardProject) {
            useDashboardStore.getState().setBasicNavigation(activeCardProject.id, 'xomni')
          }
          return
        }
        if (path.startsWith('slack')) {
          setTopbarMode('card')
          setIsNewTab(false)
          setShowCompanyObservability(false)
          setActiveHub(null)
          if (activeCardProject) {
            useDashboardStore.getState().setBasicNavigation(activeCardProject.id, 'slack')
          }
          return
        }
        if (path.startsWith('teams')) {
          setTopbarMode('card')
          setIsNewTab(false)
          setShowCompanyObservability(false)
          setActiveHub(null)
          if (activeCardProject) {
            useDashboardStore.getState().setBasicNavigation(activeCardProject.id, 'teams')
          }
          return
        }
        if (path.startsWith('whatsapp')) {
          setTopbarMode('card')
          setIsNewTab(false)
          setShowCompanyObservability(false)
          setActiveHub(null)
          if (activeCardProject) {
            useDashboardStore.getState().setBasicNavigation(activeCardProject.id, 'whatsapp')
          }
          return
        }
        if (path.startsWith('settings')) {
          setUnifiedSettingsOpen(true)
          return
        }
        if (path.startsWith('observability')) {
          setShowCompanyObservability(true)
          return
        }
        if (path.startsWith('profiles') || path.startsWith('accounts')) {
          setAccountsModalOpen(true)
          return
        }
        if (path.startsWith('newtab')) {
          handleNewTab()
          return
        }
      }

      setBrowserUrl(url)
      setTopbarMode('browser')
      setShowCompanyObservability(false)
      setActiveHub(null)
      setIsNewTab(false)
      const domain = url.replace(/^https?:\/\//i, '').split('/')[0] || 'Browser'
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTabId ? { ...t, url, title: domain } : t))
      )

      const targetProfileId = activeProfileId || profiles[0]?.id || 'default'
      const linkId = activeTabId
      const bounds = viewportBounds()
      void window.api.profiles.activateCustomLink(targetProfileId, linkId, url, bounds)
      setActiveCustomLinkId(linkId)
      useProfileStore.setState({ activeProfileId: targetProfileId, activeAppId: null })
      setStatusLine(`Browsing ${url}`)
    },
    [activeProfileId, profiles, activeTabId, activeCardProject, handleNewTab]
  )

  const isDashboardActive = Boolean(
    topbarMode !== 'browser' &&
    !activeCustomLinkId &&
    !showObserverView &&
    (!basicActiveTab || basicActiveTab === 'dashboard') &&
    (showDashboard || (topbarMode === 'card' && showCosmicCard))
  )

  const activeViewUrl = useMemo(() => {
    if (topbarMode === 'browser') {
      const activeTab = tabs.find((t) => t.id === activeTabId)
      return isNewTab || !activeTab?.url ? 'cosmic://newtab' : activeTab.url
    }
    if (isNewTab) return 'cosmic://newtab'
    if (showCompanyObservability) return 'cosmic://observability'
    if (showDashboardSettingsHub) return 'cosmic://settings/dashboard'
    if (activeHub) return `cosmic://hub/${encodeURIComponent(activeHub.name || activeHub.id)}`
    if (topbarMode === 'card') {
      const pName = encodeURIComponent(activeCardProject?.name || activeCardProject?.teamName || 'project')
      if (basicActiveTab === 'dashboard') {
        return 'cosmic://dashboard'
      }
      if (basicActiveTab === 'ai' || basicActiveTab === 'xomni') {
        return `cosmic://xomni/${pName}`
      }
      if (basicActiveTab === 'slack') {
        const slackSource = activeCardProject?.sources?.find((s) => s.platform === 'slack')
        const wsId = slackSource?.workspaceId || activeProfile?.apps.slack.pinnedWorkspaces[0]?.teamId
        return wsId ? `https://app.slack.com/client/${wsId}` : 'https://app.slack.com/client'
      }
      if (basicActiveTab === 'teams' || basicActiveTab === 'c:teams') {
        return 'https://teams.microsoft.com/v2/'
      }
      if (basicActiveTab === 'whatsapp' || basicActiveTab === 'c:whatsapp') {
        return 'https://web.whatsapp.com/'
      }
      if (basicActiveTab === 'settings') {
        return `cosmic://settings/${pName}`
      }
      if (basicActiveTab?.startsWith('c:link:')) {
        const linkId = basicActiveTab.replace('c:link:', '')
        const link = (activeProfile?.customLinks ?? []).find((l) => l.id === linkId)
        return link?.url || 'https://google.com'
      }
      return `cosmic://dashboard/${pName}`
    }
    return browserUrl || 'https://google.com'
  }, [
    topbarMode,
    tabs,
    activeTabId,
    isNewTab,
    showCompanyObservability,
    showDashboardSettingsHub,
    activeHub,
    activeCardProject,
    basicActiveTab,
    activeProfile,
    browserUrl
  ])

  const showEmbed = Boolean(
    adminAuthenticated &&
    activeProfile &&
    (activeAppId || activeCustomLinkId) &&
    !isNewTab &&
    !showCompanyObservability &&
    !showDashboardSettingsHub &&
    !tabObservabilityOpen &&
    !activeHub &&
    !apiDrawerState.isOpen &&
    !showDashboard &&
    !showCosmicCard &&
    !showObserverView &&
    !wizardOpen &&
    !browserAuthBusy &&
    !locked &&
    !unifiedSettingsOpen &&
    !cmdkOpen &&
    !platformSettings &&
    !addPlatformOpen &&
    !accountsModalOpen &&
    !showOnboarding &&
    !newProjectModalOpen &&
    !newProfileModalOpen &&
    !cardPickerOpen &&
    !cardAddProject &&
    !sidebarDeleteTarget &&
    !createCardModalOpen
  )

  const isAnyOverlayModalOpen = Boolean(
    controlModalSource ||
    unifiedSettingsOpen ||
    cmdkOpen ||
    apiDrawerState.isOpen ||
    platformSettings ||
    addPlatformOpen ||
    accountsModalOpen ||
    showOnboarding ||
    showDashboardSettingsHub ||
    showAgentPromptHub ||
    showAgentWorkingHub ||
    tabObservabilityOpen ||
    newProjectModalOpen ||
    newProfileModalOpen ||
    cardPickerOpen ||
    cardAddProject ||
    sidebarDeleteTarget ||
    createCardModalOpen
  )

  useEffect(() => {
    if (isAnyOverlayModalOpen) {
      void window.api?.profiles?.setEmbedVisible?.(false)
    } else {
      const shouldBeVisible = Boolean(
        adminAuthenticated &&
        !isNewTab &&
        !showCompanyObservability &&
        !showDashboardSettingsHub &&
        !activeHub &&
        !showDashboard &&
        !wizardOpen &&
        !browserAuthBusy &&
        !locked &&
        ((topbarMode === 'browser' && activeCustomLinkId) ||
         (topbarMode === 'card' && (basicActiveTab === 'slack' || basicActiveTab === 'teams' || basicActiveTab === 'whatsapp' || basicActiveTab?.startsWith('c:'))))
      )
      if (shouldBeVisible) {
        void window.api?.profiles?.setEmbedVisible?.(true)
      }
    }
  }, [
    isAnyOverlayModalOpen,
    adminAuthenticated,
    isNewTab,
    showCompanyObservability,
    showDashboardSettingsHub,
    activeHub,
    showDashboard,
    wizardOpen,
    browserAuthBusy,
    locked,
    topbarMode,
    activeCustomLinkId,
    basicActiveTab
  ])

  useEffect(() => {
    if (showDashboard) {
      void window.api?.profiles?.setEmbedVisible?.(false)
      void window.api?.profiles?.clearCardSlackEmbed?.()
    }
  }, [showDashboard])

  useEffect(() => {
    if (!splitOn || !activeProfileId || !activeAppId || !splitSecondary) {
      void window.api.profiles.clearSplit()
      return
    }
    const { primary, secondary } = splitBounds()
    void window.api.profiles.activateSplit(
      { profileId: activeProfileId, appId: activeAppId, bounds: primary },
      {
        profileId: splitSecondary.profileId,
        appId: splitSecondary.appId,
        bounds: secondary
      }
    )
  }, [splitOn, activeProfileId, activeAppId, splitSecondary])

  const setSidebarCollapsed = useCallback(
    (collapsed: boolean) => {
      void window.api.app.setSettings({ sidebarCollapsed: collapsed }).then((s) => {
        const previousCollapsed = sidebarCollapsedRef.current
        sidebarCollapsedRef.current = s.sidebarCollapsed
        setSettings(s)
        if (!s.sidebarCollapsed) {
          applySidebarWidth(s.sidebarWidth)
          if (toastTimerRef.current) {
            clearTimeout(toastTimerRef.current)
            toastTimerRef.current = null
          }
          setToast(null)
        } else {
          const message = sidebarToastFor(previousCollapsed, s.sidebarCollapsed)
          if (message) showToast(message, 6000)
        }
        window.dispatchEvent(new Event('resize'))
        window.dispatchEvent(new CustomEvent('layout-bounds-change'))
        const startTime = Date.now()
        const loop = () => {
          window.dispatchEvent(new CustomEvent('layout-bounds-change'))
          if (Date.now() - startTime < 420) {
            window.requestAnimationFrame(loop)
          }
        }
        window.requestAnimationFrame(loop)

        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            const bounds = viewportBounds()
            if (useProfileStore.getState().activeAppId && !showCosmicCard) {
              void window.api.profiles.updateBounds(bounds)
            }
          })
        })
      })
    },
    [showToast]
  )

  const handleAddGoogle = useCallback(async () => {
    const hint = email.trim()
    setInitialNewProfileEmail(hint || null)
    setEmail('')
    setNewProfileModalOpen(true)
  }, [email])

  const handleSidebarResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault()
      const startX = e.clientX
      const startW = settings.sidebarWidth
      const target = e.currentTarget
      target.classList.add('is-dragging')
      document.body.classList.add('is-resizing-sidebar')
      target.setPointerCapture(e.pointerId)

      const onMove = (ev: PointerEvent): void => {
        const maxW = Math.max(900, Math.round(window.innerWidth * 0.6))
        const next = Math.min(maxW, Math.max(220, Math.round(startW + (ev.clientX - startX))))
        applySidebarWidth(next)
        setSettings((s) => (s.sidebarWidth === next ? s : { ...s, sidebarWidth: next }))
      }

      const onUp = (ev: PointerEvent): void => {
        target.releasePointerCapture(ev.pointerId)
        target.classList.remove('is-dragging')
        document.body.classList.remove('is-resizing-sidebar')
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
        const raw = getComputedStyle(document.documentElement).getPropertyValue('--sidebar-width')
        const width = Number.parseInt(raw, 10)
        const finalW = Number.isFinite(width) ? width : startW
        void window.api.app.setSettings({ sidebarWidth: finalW }).then((s) => {
          setSettings(s)
          applySidebarWidth(s.sidebarWidth)
        })
        window.requestAnimationFrame(() => {
          const bounds = viewportBounds()
          if (useProfileStore.getState().activeAppId) {
            void window.api.profiles.updateBounds(bounds)
          }
        })
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
    },
    [settings.sidebarWidth]
  )

  const handleAuthDockBounds = useCallback((bounds: ViewportBounds) => {
    void window.api.profiles.syncChromeEmbedBounds(bounds)
  }, [])

  const handleBoundsChange = useCallback(
    (bounds: ViewportBounds) => {
      if (topbarMode === 'browser' && activeCustomLinkId) {
        void window.api.profiles.updateBounds(bounds)
      } else if (activeProfileId && activeAppId && showEmbed && !splitOn) {
        void window.api.profiles.updateBounds(bounds)
      }
    },
    [topbarMode, activeCustomLinkId, activeProfileId, activeAppId, showEmbed, splitOn]
  )

  const handleSelectProfile = useCallback(
    async (profileId: string | null) => {
      setActiveCustomLinkId(null)
      if (!profileId) {
        useProfileStore.setState({ activeProfileId: null, activeAppId: null })
        useDashboardStore.getState().setCosmicNavigation('all', null)
        return
      }
      if (profileId === activeProfileId) {
        return
      }
      const profile = useProfileStore.getState().profiles.find((p) => p.id === profileId)
      const lastApp = lastAppByProfile.current[profileId]
      if (lastApp && profile?.apps[lastApp].sessionStatus === 'signed-in') {
        await selectApp(profileId, lastApp, viewportBounds())
        return
      }
      await activateProfile(profileId, viewportBounds())
      setStatusLine('Choose Slack, Teams, or WhatsApp under the profile.')
    },
    [activeProfileId, activateProfile, selectApp]
  )

  const handleSelectCustomLink = useCallback(
    async (profileId: string, link: import('../../shared/types').CustomLink) => {
      closeDashboard()
      setActiveCustomLinkId(link.id)
      useProfileStore.setState({ activeProfileId: profileId, activeAppId: null })
      const bounds = viewportBounds()
      await window.api.profiles.activateCustomLink(profileId, link.id, link.url, bounds)
      setStatusLine(`Viewing ${link.name} · ${link.url}`)
    },
    [closeDashboard]
  )

  const handleSidebarSelectApp = useCallback(
    (profileId: string, appId: AppId) => {
      setActiveCustomLinkId(null)
      void (async () => {
        closeDashboard()
        const refreshed = useProfileStore.getState().profiles.find((p) => p.id === profileId)
        const signedIn = refreshed?.apps[appId].sessionStatus === 'signed-in'

        if (appId === 'slack') {
          if (!signedIn) {
            setLocalAuthPhase('slack')
            setStatusLine('Opening Chrome for Slack…')
            await nextPaint()
            try {
              await startAppLogin(profileId, appId, viewportBounds())
              const after = useProfileStore.getState().profiles.find((p) => p.id === profileId)
              if (after?.apps.slack.sessionStatus === 'signed-in') {
                await selectApp(profileId, 'slack', viewportBounds())
                lastAppByProfile.current[profileId] = 'slack'
                setStatusLine('Slack embedded — same Google browser session.')
              }
            } finally {
              setLocalAuthPhase(null)
            }
          } else {
            await selectApp(profileId, appId, viewportBounds())
            lastAppByProfile.current[profileId] = appId
            setStatusLine('Slack embedded in the right pane.')
          }
          return
        }

        await selectApp(profileId, appId, viewportBounds())
        lastAppByProfile.current[profileId] = appId
        setStatusLine(
          appId === 'teams'
            ? 'Microsoft sign-in opens in the right pane, then Teams.'
            : 'WhatsApp Web — scan the QR with your phone if prompted.'
        )
      })()
    },
    [closeDashboard, selectApp, startAppLogin]
  )

  const handleCreateAndAuthProfile = useCallback(
    async (
      displayName: string,
      targetEmail: string,
      mode?: 'under_global' | 'individual' | 'both',
      forceReauth?: boolean
    ) => {
      const hint = targetEmail.trim()
      if (!hint) return
      setLocalAuthPhase('google')
      setStatusLine('Opening Chrome for Google authentication…')
      try {
        const profile = await createProfile(hint, activeCompany?.id)
        const targetProfileId = profile.id
        const finalDisplayName = displayName.trim() || hint
        await window.api.profiles.setCustomName(profile.id, finalDisplayName)

        // Set account scope: 'global' for global pool, 'individual' for individual client profiles, or 'both'
        const scope = mode === 'under_global' ? 'global' : mode === 'both' ? 'both' : 'individual'
        await window.api.profiles.setAccountScope(targetProfileId, scope)
        await loadProfiles()

        const latest = useProfileStore.getState().profiles.find((p) => p.id === targetProfileId)
        const googleOk = latest?.googleAuthStatus === 'signed-in'

        if (googleOk && !forceReauth) {
          await activateProfile(targetProfileId, viewportBounds())
          setToast(
            mode === 'both'
              ? `Profile ${finalDisplayName} linked to Global & Individual accounts!`
              : mode === 'under_global'
                ? `Account ${finalDisplayName} linked to Global accounts!`
                : `Profile ${finalDisplayName} ready.`
          )
          return
        }

        useProfileStore.setState((s) => ({
          profiles: s.profiles.map((p) =>
            p.id === targetProfileId ? { ...p, googleAuthStatus: 'signing-in' } : p
          )
        }))
        await activateProfile(targetProfileId, viewportBounds())
        await nextPaint()
        await new Promise((r) => setTimeout(r, 50))
        setStatusLine('Waiting for Google / 2SV…')
        await startGoogleAuth(targetProfileId, viewportBounds())
        await loadProfiles()
        const updated = useProfileStore.getState().profiles.find((p) => p.id === targetProfileId)
        if (updated?.googleAuthStatus === 'signed-in') {
          setToast(
            mode === 'both'
              ? `Google verified! Account available in Global and Individual profiles.`
              : mode === 'under_global'
                ? `Google verified and added to Global Accounts!`
                : `Google verified! Profile ${displayName || hint} created.`
          )
          setStatusLine('Google done. Open Slack under this profile to continue.')
        } else if (!updated) {
          setStatusLine('Cancelled — unsigned profile removed.')
        } else {
          setStatusLine('Google sign-in did not finish. Try again.')
        }
      } catch (err) {
        setStatusLine(String(err))
      } finally {
        setLocalAuthPhase(null)
      }
    },
    [createProfile, activateProfile, startGoogleAuth, loadProfiles]
  )

  const handleCancelChrome = useCallback(() => {
    void window.api.profiles.cancelAuthBusy(activeProfileId ?? undefined)
    void window.api.profiles.cancelChromeEmbed()
    setLocalAuthPhase(null)
    setStatusLine('Cancelled.')
    void loadProfiles()
  }, [activeProfileId, loadProfiles])

  const handleOpenWorkspace = useCallback(
    (profileId: string, appId: AppId, teamId: string) => {
      // Opening a workspace paints the native Slack view; the dashboard must
      // close first so React and the embed stay in sync (same as app rows).
      closeDashboard()
      void (async () => {
        await openWorkspace(profileId, appId, teamId, viewportBounds())
        const profile = useProfileStore.getState().profiles.find((p) => p.id === profileId)
        const available = profile?.apps[appId].availableWorkspaces.find((w) => w.teamId === teamId)
        const pinned = profile?.apps[appId].pinnedWorkspaces.find((w) => w.teamId === teamId)
        const next = await window.api.app.pushRecent({
          profileId,
          appId,
          teamId,
          label:
            available?.lastChannelName?.trim() || available?.teamName || pinned?.teamName || teamId
        })
        setSettings(next)
      })()
    },
    [closeDashboard, openWorkspace]
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!adminAuthenticated) return
      const meta = e.metaKey || e.ctrlKey
      if (meta && e.key === ',') {
        e.preventDefault()
        setUnifiedSettingsTab('general')
        setUnifiedSettingsOpen((o) => !o)
        return
      }
      if (meta && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        setSidebarCollapsed(!settings.sidebarCollapsed)
        return
      }
      if (meta && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdkOpen((o) => !o)
        return
      }
      if (meta && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        void window.api.app.lock()
        return
      }
      if (e.key === 'Escape') {
        if (unifiedSettingsOpen) {
          setUnifiedSettingsOpen(false)
          return
        }
        if (showObserverView) {
          setShowObserverView(false)
          return
        }
        if (cmdkOpen) {
          setCmdkOpen(false)
          return
        }
        if (browserAuthBusy || localAuthPhase) {
          e.preventDefault()
          handleCancelChrome()
        }
        return
      }
      if (!meta || locked) return
      if (e.key >= '1' && e.key <= '9' && !e.shiftKey) {
        const idx = Number(e.key) - 1
        const profile = useProfileStore.getState().profiles[idx]
        if (profile) {
          e.preventDefault()
          void handleSelectProfile(profile.id)
        }
        return
      }
      if (e.shiftKey && activeProfileId) {
        const k = e.key.toLowerCase()
        if (k === 's') {
          e.preventDefault()
          handleSidebarSelectApp(activeProfileId, 'slack')
        } else if (k === 't') {
          e.preventDefault()
          handleSidebarSelectApp(activeProfileId, 'teams')
        } else if (k === 'w') {
          e.preventDefault()
          handleSidebarSelectApp(activeProfileId, 'whatsapp')
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [
    adminAuthenticated,
    activeProfileId,
    browserAuthBusy,
    localAuthPhase,
    cmdkOpen,
    showObserverView,
    settings.sidebarCollapsed,
    locked,
    handleSelectProfile,
    handleSidebarSelectApp,
    handleCancelChrome,
    setSidebarCollapsed
  ])

  const activeAgentPlatform = useMemo(() => {
    if (isDashboardActive) return 'dashboard'
    if (topbarMode === 'browser') return 'web'
    if (activePlatformControl?.platform) return activePlatformControl.platform
    if (activePlatformSource?.platform) return activePlatformSource.platform
    if (basicActiveTab === 'slack') return 'slack'
    if (basicActiveTab === 'teams' || basicActiveTab === 'c:teams') return 'teams'
    if (basicActiveTab === 'whatsapp' || basicActiveTab === 'c:whatsapp') return 'whatsapp'
    if (basicActiveTab?.startsWith('c:link:') || basicActiveTab?.startsWith('c:preset:')) return 'web'
    return 'web'
  }, [isDashboardActive, topbarMode, activePlatformControl, activePlatformSource, basicActiveTab])

  const isPlatformConnected = useMemo(() => {
    if (isDashboardActive) return true
    if (topbarMode === 'browser') return true
    if (!resolvedActiveCardProject) return false
    const platform =
      basicActiveTab === 'slack'
        ? 'slack'
        : basicActiveTab === 'teams' || basicActiveTab === 'c:teams'
          ? 'teams'
          : basicActiveTab === 'whatsapp' || basicActiveTab === 'c:whatsapp'
            ? 'whatsapp'
            : null
    if (platform) {
      if (!activePlatformSource) return false
      return activePlatformSource.status === 'connected'
    }
    return true
  }, [isDashboardActive, topbarMode, resolvedActiveCardProject, basicActiveTab, activePlatformSource])

  const activeConnectionStatus = isPlatformConnected ? 'Connected' : 'Disconnected / Awaiting Login'

  const activePartitionKey = useMemo(() => {
    if (resolvedActiveCardProject?.id) {
      const platform = (activeAgentPlatform && activeAgentPlatform !== 'dashboard')
        ? activeAgentPlatform
        : (resolvedActiveCardProject.sources?.[0]?.platform || 'slack')
      return `persist:card-${resolvedActiveCardProject.id}-${platform}`
    }
    if (activeProfileId) return `persist:profile-${activeProfileId}`
    return 'persist:default'
  }, [resolvedActiveCardProject?.id, resolvedActiveCardProject?.sources, activeAgentPlatform, activeProfileId])

  const activeAgentName = useMemo(() => {
    if (activeAgentPlatform === 'dashboard') return 'Dashboard Analytical Copilot'
    if (activeAgentPlatform === 'teams') return 'Teams Agent'
    if (activeAgentPlatform === 'whatsapp') return 'WhatsApp Agent'
    if (activeAgentPlatform === 'web') return 'Webview Copilot'
    return 'Slack Agent'
  }, [activeAgentPlatform])

  const resolvedActiveTabTitle = useMemo(() => {
    if (topbarMode === 'browser') {
      return tabs.find((t) => t.id === activeTabId)?.title || 'Browser Tab'
    }
    if (isDashboardActive) {
      return 'Project Overview & Feeds'
    }
    const plat = (activeAgentPlatform || basicActiveTab || '').toLowerCase()
    if (plat === 'whatsapp') return 'WhatsApp Web'
    if (plat === 'teams') return 'Microsoft Teams'
    if (plat === 'slack') return 'Slack Workspace'
    return activeCardProject?.name || basicActiveTab || 'Platform Tab'
  }, [topbarMode, tabs, activeTabId, isDashboardActive, activeAgentPlatform, basicActiveTab, activeCardProject?.name])

  const activeProjectAgentSettings = useMemo(() => {
    if (!activeCardProject?.dashboardRules?.agentPrompts) return undefined
    return activeCardProject.dashboardRules.agentPrompts[activeAgentPlatform]
  }, [activeCardProject, activeAgentPlatform])

  const handleSaveAgentPrompt = useCallback(
    async (config: AgentPromptConfig): Promise<void> => {
      if (!activeCardProject) {
        setToast('No active project selected')
        return
      }
      const currentRules = activeCardProject.dashboardRules || {}
      const currentPrompts = currentRules.agentPrompts || {}
      const nextPrompts = {
        ...currentPrompts,
        [config.platform]: {
          activePersona: config.activePersona,
          customInstructions: config.customInstructions,
          ingestRecentCount: config.ingestRecentCount,
          injectBlockers: config.injectBlockers,
          injectDeliverables: config.injectDeliverables,
          cardPrompts: config.cardPrompts,
          scrapeLimits: config.scrapeLimits
        }
      }
      await useDashboardStore.getState().upsertProject({
        ...activeCardProject,
        dashboardRules: {
          ...currentRules,
          agentPrompts: nextPrompts
        }
      })
      await useDashboardStore.getState().loadSnapshot()
      const platformLabel =
        config.platform === 'dashboard' ? 'Dashboard AI' : `${config.platform.toUpperCase()} Agent`
      setToast(`${platformLabel} prompt & persona saved for ${activeCardProject.name}`)
    },
    [activeCardProject, setToast]
  )

  const handleResetAgentPrompt = useCallback(async (): Promise<void> => {
    if (!activeCardProject) return
    const currentRules = activeCardProject.dashboardRules || {}
    const currentPrompts = { ...(currentRules.agentPrompts || {}) }
    delete currentPrompts[activeAgentPlatform]
    await useDashboardStore.getState().upsertProject({
      ...activeCardProject,
      dashboardRules: {
        ...currentRules,
        agentPrompts: Object.keys(currentPrompts).length > 0 ? currentPrompts : undefined
      }
    })
    await useDashboardStore.getState().loadSnapshot()
    const platformLabel =
      activeAgentPlatform === 'dashboard' ? 'Dashboard AI' : `${activeAgentPlatform.toUpperCase()} Agent`
    setToast(`Reset ${platformLabel} settings to defaults for ${activeCardProject.name}`)
  }, [activeCardProject, activeAgentPlatform, setToast])

  if (!adminReady) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0A0B0E] text-slate-300 text-sm font-sans select-none">
        <div className="flex items-center gap-3 bg-[#161822] px-5 py-3 rounded-xl border border-indigo-500/20 shadow-2xl shadow-indigo-950/40">
          <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          <span className="font-medium tracking-wide">Starting Cosmic Browser...</span>
        </div>
      </div>
    )
  }

  if (!adminAuthenticated) {
    return (
      <AdminLoginOverlay
        configured={adminConfigured}
        envPathHint={adminEnvPathHint}
        onSuccess={() => setAdminAuthenticated(true)}
      />
    )
  }

  return (
    <>
      <div className="app-shell flex flex-col w-screen h-screen overflow-hidden bg-[#0a0b0e]">
        {/* Chrome Top Chrome: Omnibox & Bookmarks & Card Tabs Strip */}
        <OmniboxBar
          currentUrl={activeViewUrl}
          isSocialChat={
            Boolean(
              (topbarMode === 'card' &&
                (basicActiveTab?.startsWith('m:social:') ||
                  basicActiveTab?.startsWith('social:') ||
                  basicActiveTab?.startsWith('c:social:'))) ||
                activeViewUrl?.includes('cosmic://social')
            )
          }
          activeCompany={activeCompany}
          companies={companies}
          activeProfile={activeProfile}
          profiles={companyProfiles}
          tabs={tabs}
          activeTabId={activeTabId}
          activeProjectName={activeCardProject?.name || activeCardProject?.teamName || null}
          activeProjectId={activeCardProject?.id || null}
          allProjects={allProjectsList}
          onSelectProject={handleSelectProjectFromNavbar}
          cardTabs={projectCardTabs}
          cardSettingsTab={cardSettingsTab}
          showAddWebsiteToCard={settings.showTopbarAddWebsite ?? false}
          activeMode={topbarMode}
          sidebarCollapsed={settings.sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed(!settings.sidebarCollapsed)}
          onAddWebsiteToCard={() => {
            if (activeCardProject) {
              setCardAddProject(activeCardProject)
            }
          }}
          onSelectTab={handleSelectTab}
          onCloseTab={handleCloseTab}
          onNewTab={handleNewTab}
          onNavigate={handleOmniboxNavigate}
          onGoBack={() => {
            const targetProfileId = activeProfileId || profiles[0]?.id || 'default'
            if (topbarMode === 'browser' && activeCustomLinkId) {
              void window.api?.profiles?.navigateCustomLink?.(targetProfileId, activeCustomLinkId, 'back')
            }
          }}
          onGoForward={() => {
            const targetProfileId = activeProfileId || profiles[0]?.id || 'default'
            if (topbarMode === 'browser' && activeCustomLinkId) {
              void window.api?.profiles?.navigateCustomLink?.(targetProfileId, activeCustomLinkId, 'forward')
            }
          }}
          onReload={() => {
            const targetProfileId = activeProfileId || profiles[0]?.id || 'default'
            if (topbarMode === 'browser' && activeCustomLinkId) {
              void window.api?.profiles?.reloadCustomLink?.(targetProfileId, activeCustomLinkId)
            } else if (activeAppId) {
              void window.api?.profiles?.reloadCardEmbed?.()
            }
          }}
          onSelectCompany={(c) => {
            setActiveCompany(c)
            setToast(`Switched company to ${c.name}`)
          }}
          onCreateCompany={handleCreateCompany}
          onSelectProfile={(p) => {
            void handleSelectProfile(p ? p.id : null)
          }}
          rightSidebarOpen={rightControlSidebarOpen}
          onToggleRightSidebar={() => {
            setRightControlSidebarOpen((prev) => {
              const next = !prev
              window.requestAnimationFrame(() => {
                const bounds = viewportBounds()
                if (topbarMode === 'browser' && activeCustomLinkId) {
                  void window.api.profiles.updateBounds(bounds)
                } else if (activeProfileId && activeAppId && showEmbed && !splitOn) {
                  void window.api.profiles.updateBounds(bounds)
                }
              })
              return next
            })
          }}
          onToggleFullScreen={() => {
            const e = new KeyboardEvent('keydown', { key: 'b', ctrlKey: true })
            window.dispatchEvent(e)
          }}
          onOpenObservability={() => {
            setShowCompanyObservability(true)
            setIsNewTab(false)
            setActiveHub(null)
            void window.api?.profiles?.setEmbedVisible?.(false)
          }}
          onOpenAddProfile={() => setNewProfileModalOpen(true)}
          onOpenSettings={() => setUnifiedSettingsOpen(true)}
          sidebarLook={settings.sidebarLook ?? 'basic'}
          showLookSwitcher={settings.showLookSwitcher ?? false}
          onSelectLook={(lk) => {
            void window.api.app.setSettings({ sidebarLook: lk }).then(setSettings)
          }}
          pinnedProjects={pinnedProjects}
          onSelectPinnedProject={handleSelectPinnedProject}
          sidebarButtons={settings.sidebarButtons}
          onAddPlatform={() => setAddPlatformOpen(true)}
          onNewProject={() => {
            useDashboardStore.getState().openDashboard()
            setNewProjectModalOpen(true)
          }}
          onObserver={() => setShowObserverView(true)}
          onOpenProfilesHub={() => setAccountsModalOpen(true)}
          showProjectCards={settings.showProjectCardsInProfileMenu ?? true}
          onRenameProject={handleRenameProject}
        />

        <div className="app-body flex flex-1 w-full h-[calc(100vh-theme(spacing.10))] overflow-hidden relative">
          <div
            className={`sidebar-rail${settings.sidebarCollapsed ? ' is-collapsed' : ''}`}
            style={{
              width: settings.sidebarCollapsed ? 44 : settings.sidebarWidth
            }}
            onTransitionEnd={(e) => {
              if (e.propertyName !== 'width') return
              const bounds = viewportBounds()
              if (useProfileStore.getState().activeAppId) {
                void window.api.profiles.updateBounds(bounds)
              }
            }}
          >
            <div className="sidebar-rail-expanded" aria-hidden={settings.sidebarCollapsed}>
              {sidebarPanelMode === 'projects' ? (
                <ProfileSidebar
                  dashboardSlot={<DashboardRail />}
                  profiles={companyProfiles}
                  activeProfileId={activeProfileId}
                  activeAppId={activeAppId}
                  selectedTeamId={selectedTeamId}
                  email={email}
                  onEmailChange={setEmail}
                  googleBusy={browserAuthBusy || localAuthPhase === 'google'}
                  statusLine={error ?? statusLine}
                  unreadCounts={unreadCounts}
                  recentWorkspaces={settings.recentWorkspaces}
                  onAddGoogle={() => void handleAddGoogle()}
                  onCancelGoogle={handleCancelChrome}
                  onToggleSidebar={() => setSidebarCollapsed(true)}
                  onSelect={(id) => void handleSelectProfile(id)}
                  onSelectApp={handleSidebarSelectApp}
                  onDelete={(id) => {
                    const p = profiles.find((x) => x.id === id)
                    if (!p) return
                    const linked = (snapshot?.projects ?? [])
                      .filter((proj) => proj.project.profileId === id)
                      .map((proj) => ({
                        id: proj.project.id,
                        name: proj.project.name || proj.project.teamName || 'Card'
                      }))
                    setSidebarDeleteTarget({
                      id,
                      name: p.customName || p.displayName,
                      email: p.displayName,
                      cards: linked
                    })
                  }}
                  onRename={(id, name) => {
                    void window.api.profiles.setCustomName(id, name).then(applyProfileUpdate)
                  }}
                  onToggleMute={(id, muted) => {
                    void window.api.profiles.setMuted(id, muted).then(applyProfileUpdate)
                  }}
                  onReorder={(ids) => {
                    void window.api.profiles.reorder(ids).then((list) => {
                      useProfileStore.setState({ profiles: list })
                    })
                  }}
                  onOpenInSplit={(profileId, appId) => {
                    if (!settings.splitViewEnabled) {
                      setToast('Enable Split view in Settings first.')
                      return
                    }
                    setSplitSecondary({ profileId, appId })
                  }}
                  onOpenWorkspace={handleOpenWorkspace}
                  syncingProfileId={null}
                  onSyncWorkspaces={() => undefined}
                  onPinFromAvailable={(profileId, appId, teamId) => {
                    void pinFromAvailable(profileId, appId, teamId)
                  }}
                  onUnpin={(profileId, appId, teamId) => {
                    void unpinWorkspace(profileId, appId, teamId)
                  }}
                  onDismissError={clearError}
                  onPlatformSettings={(profileId, appId) => {
                    setPlatformSettings({ profileId, appId })
                  }}
                  onAddPlatform={() => {
                    setAddPlatformOpen(true)
                  }}
                  onNewProject={() => {
                    useDashboardStore.getState().openDashboard()
                    setNewProjectModalOpen(true)
                  }}
                  onNewProfile={() => setNewProfileModalOpen(true)}
                  onObserver={() => {
                    setShowObserverView(true)
                  }}
                  onOpenAccountsSettings={() => {
                    setUnifiedSettingsTab('general')
                    setUnifiedSettingsOpen(true)
                  }}
                  onOpenProfilesHub={() => {
                    setAccountsModalOpen(true)
                  }}
                  activeCustomLinkId={activeCustomLinkId}
                  onSelectCustomLink={handleSelectCustomLink}
                  sidebarLook={settings.sidebarLook ?? 'new-cosmic'}
                  showLookSwitcher={settings.showLookSwitcher ?? false}
                  showRecentSection={settings.showRecentSection ?? true}
                  showGoogleEmailInputInSidebar={settings.showGoogleEmailInputInSidebar ?? true}
                  showObserverViewHeader={settings.showObserverViewHeader ?? false}
                  baseAppLayout={settings.baseAppLayout ?? 'standard'}
                  showSidebarItemActions={settings.showSidebarItemActions ?? true}
                  showSidebarProfileHideButton={settings.showSidebarProfileHideButton ?? false}
                  showSidebarProfileNavButton={settings.showSidebarProfileNavButton ?? settings.showCosmicProfileNavButtons ?? true}
                  showSidebarDashboardNavButton={settings.showSidebarDashboardNavButton ?? settings.showCosmicProfileNavButtons ?? true}
                  showCosmicProfileNavButtons={settings.showCosmicProfileNavButtons ?? true}
                  sidebarButtons={settings.sidebarButtons}
                  onLookChange={(look) => {
                    void window.api?.profiles?.setEmbedVisible?.(false)
                    void window.api?.profiles?.clearCardSlackEmbed?.()
                    void window.api.app.setSettings({ sidebarLook: look }).then((next) => {
                      setSettings(next)
                    })
                  }}
                  onToast={setToast}
                />
              ) : (
                <XomniSidebarPanel
                  project={activeCardProject}
                  onClose={() => setSidebarPanelMode('projects')}
                  onToggleSidebar={() => setSidebarCollapsed(true)}
                  onOpenControl={(sourceId) => {
                    if (!activeCardProject) return
                    const src =
                      activeCardProject.sources?.find(
                        (s) => s.id === sourceId || s.platform === 'slack'
                      ) ??
                      activeCardProject.sources?.[0] ??
                      null
                    setControlModalSource(src)
                  }}
                  onOpenFull={() => {
                    if (activeCardProject) {
                      setTopbarMode('card')
                      setIsNewTab(false)
                      setShowCompanyObservability(false)
                      setActiveHub(null)
                      void window.api?.profiles?.setEmbedVisible?.(false)
                      void window.api?.profiles?.clearCardSlackEmbed?.()
                      useDashboardStore.getState().setBasicNavigation(activeCardProject.id, 'xomni')
                    }
                  }}
                />
              )}
              <div
                className="sidebar-resizer"
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize sidebar"
                aria-valuemin={220}
                aria-valuemax={1400}
                aria-valuenow={settings.sidebarWidth}
                tabIndex={settings.sidebarCollapsed ? -1 : 0}
                onPointerDown={handleSidebarResizeStart}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                  e.preventDefault()
                  const delta = e.key === 'ArrowRight' ? 16 : -16
                  const maxW = Math.max(900, Math.round(window.innerWidth * 0.6))
                  const next = Math.min(maxW, Math.max(220, settings.sidebarWidth + delta))
                  applySidebarWidth(next)
                  void window.api.app.setSettings({ sidebarWidth: next }).then((s) => {
                    setSettings(s)
                    applySidebarWidth(s.sidebarWidth)
                  })
                }}
              />
            </div>

            <aside
              className="sidebar-collapsed-rail"
              aria-label="Sidebar hidden"
              aria-hidden={!settings.sidebarCollapsed}
            >
              <div className="sidebar-rail-top flex flex-col items-center gap-2 w-full pt-1">
                <button
                  type="button"
                  className={`sidebar-rail-btn ${sidebarPanelMode === 'projects' && !settings.sidebarCollapsed ? 'active' : ''}`}
                  onClick={() => {
                    if (settings.sidebarCollapsed || sidebarPanelMode !== 'projects') {
                      setSidebarPanelMode('projects')
                      setSidebarCollapsed(false)
                    } else {
                      setSidebarCollapsed(true)
                    }
                  }}
                  title={`Projects & Profiles (${modKey()}B)`}
                  aria-label="Projects & Profiles (Main Sidebar)"
                  tabIndex={settings.sidebarCollapsed ? 0 : -1}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" />
                    <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  </svg>
                </button>

                <button
                  type="button"
                  className={`sidebar-rail-btn ${sidebarPanelMode === 'xomni' && !settings.sidebarCollapsed ? 'active' : ''}`}
                  onClick={() => {
                    if (!activeCardProject && (snapshot?.projects?.length ?? 0) > 0) {
                      const firstP = snapshot!.projects[0].project
                      useDashboardStore.getState().setCosmicNavigation(firstP.profileId, firstP.id)
                    }
                    if (settings.sidebarCollapsed || sidebarPanelMode !== 'xomni') {
                      setSidebarPanelMode('xomni')
                      setSidebarCollapsed(false)
                    } else {
                      setSidebarCollapsed(true)
                    }
                  }}
                  title={`Talk to Project Agent (Xomni)${activeCardProject ? ` · ${activeCardProject.name || activeCardProject.teamName}` : ''}`}
                  aria-label="Talk to Project Agent (Xomni)"
                  tabIndex={settings.sidebarCollapsed ? 0 : -1}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="10" rx="2" />
                    <circle cx="12" cy="5" r="2" />
                    <path d="M12 7v4" />
                    <line x1="8" y1="16" x2="8" y2="16" />
                    <line x1="16" y1="16" x2="16" y2="16" />
                  </svg>
                </button>
              </div>

              <div className="sidebar-rail-bottom flex flex-col items-center mt-auto pb-1 w-full">
                <button
                  type="button"
                  className="sidebar-rail-btn"
                  onClick={() => {
                    setUnifiedSettingsTab('general')
                    setUnifiedSettingsOpen(true)
                  }}
                  title="Settings"
                  aria-label="Settings"
                  tabIndex={settings.sidebarCollapsed ? 0 : -1}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </button>
              </div>
            </aside>
          </div>

          <main className={`main-column${splitOn ? ' is-split' : ''} flex-1 flex flex-col w-full h-full relative overflow-hidden bg-[#0A0B0E]`}>
            {browserAuthBusy && authPhase ? (
              <AuthChromePane
                phase={authPhase}
                onBoundsChange={handleAuthDockBounds}
                onCancel={handleCancelChrome}
              />
            ) : null}

            {whatsappSigningIn ? (
              <div className="auth-pane-banner" role="status">
                Scan the WhatsApp QR code in the right pane to sign in.
              </div>
            ) : null}

            {showCompanyObservability ? (
              <CompanyObservabilityView
                company={activeCompany}
                profiles={companyProfiles}
                projects={projectsList}
                onClose={() => setShowCompanyObservability(false)}
                onSelectProject={(pId) => {
                  setShowCompanyObservability(false)
                  setTopbarMode('card')
                  useDashboardStore.getState().setCosmicNavigation('all', pId)
                  useDashboardStore.getState().openDashboard()
                }}
              />
            ) : activeHub ? (
              <ProfileHubView
                hub={activeHub}
                profile={activeProfile}
                projects={projectsList}
                onClose={() => setActiveHub(null)}
                onSelectProject={(pId) => {
                  setActiveHub(null)
                  setTopbarMode('card')
                  useDashboardStore.getState().setCosmicNavigation('all', pId)
                  useDashboardStore.getState().openDashboard()
                }}
              />
            ) : topbarMode === 'browser' ? (
              isNewTab ? (
                <StartPage
                  onNavigate={handleOmniboxNavigate}
                  onOpenCreateCard={() => setCreateCardModalOpen(true)}
                />
              ) : (
                <div className={`main-embed${splitOn ? ' is-split' : ''} flex-1 flex flex-col w-full h-full relative`}>
                  <SlackViewport hasActiveProfile={true} showScrapeNavbar={false} onBoundsChange={handleBoundsChange} />
                  {splitOn ? (
                    <div className="split-pane-label" aria-hidden>
                      Split
                    </div>
                  ) : null}
                </div>
              )
            ) : showObserverView ? (
              <ObserverView onBack={() => setShowObserverView(false)} />
            ) : showCosmicCard ? (
              <CosmicWorkspaceView sidebarLook={settings.sidebarLook ?? 'new-cosmic'} />
            ) : showDashboard ? (
              <DashboardView />
            ) : showEmbed ? (
              <div className={`main-embed${splitOn ? ' is-split' : ''} flex-1 flex flex-col w-full h-full relative`}>
                <SlackViewport hasActiveProfile={true} showScrapeNavbar={basicActiveTab === 'slack'} onBoundsChange={handleBoundsChange} />
                {splitOn ? (
                  <div className="split-pane-label" aria-hidden>
                    Split
                  </div>
                ) : null}
              </div>
            ) : (
              <StartPage
                onNavigate={handleOmniboxNavigate}
                onOpenCreateCard={() => setCreateCardModalOpen(true)}
              />
            )}
          </main>

          <RightTabActionSidebar
            open={rightControlSidebarOpen}
            onClose={() => setRightControlSidebarOpen(false)}
            onToggleOpen={() => {
              setRightControlSidebarOpen((prev) => {
                const next = !prev
                window.requestAnimationFrame(() => {
                  const bounds = viewportBounds()
                  if (topbarMode === 'browser' && activeCustomLinkId) {
                    void window.api.profiles.updateBounds(bounds)
                  } else if (activeProfileId && activeAppId && showEmbed && !splitOn) {
                    void window.api.profiles.updateBounds(bounds)
                  }
                })
                return next
              })
            }}
            currentUrl={activeViewUrl}
            activeTabTitle={resolvedActiveTabTitle}
            platformControl={activePlatformControl}
            onReauthenticate={activePlatformSource ? () => {
              if (activeCardProject && activePlatformSource) {
                const pId = activePlatformSource.profileId || activeProfileId || profiles[0]?.id || 'default'
                const platform = (activePlatformSource.platform || 'slack') as AppId
                void window.api.profiles.startCardAppLogin({
                  projectId: activeCardProject.id,
                  profileId: pId,
                  appId: platform,
                  bounds: viewportBounds()
                })
              }
            } : undefined}
            companyName={activeCompany?.name}
            profileName={activeProfile?.displayName || activeProfile?.customName}
            projectName={resolvedActiveCardProject?.name || resolvedActiveCardProject?.teamName || activeCardProject?.name || activeCardProject?.teamName}
            projectClient={resolvedActiveCardProject?.clientName || activeCardProject?.clientName}
            projectDescription={resolvedActiveCardProject?.workflowStatus ? `Workflow Status: ${resolvedActiveCardProject.workflowStatus}` : (activeCardProject?.workflowStatus ? `Workflow Status: ${activeCardProject.workflowStatus}` : undefined)}
            platform={activeAgentPlatform}
            connectionStatus={activeConnectionStatus}
            cardType={topbarMode === 'browser' ? 'Web Tab' : basicActiveTab}
            agentName={activeAgentName}
            agentModel="Nemotron 3.5"
            agentWriteEnabled={activePlatformSource?.channels?.some((c) => c.agentWrite) ?? true}
            isSplitMode={splitMode === 'split'}
            onToggleSplitView={() => {
              const current = useDashboardStore.getState().splitMode
              useDashboardStore.getState().setSplitMode(current === 'split' ? 'normal' : 'split')
            }}
            isDashboard={isDashboardActive}
            onOpenDashboardSettings={() => setShowDashboardSettingsHub(true)}
            onOpenDashboardEdit={() => setShowDashboardSettingsHub(true)}
            onOpenProjectSettings={() => {
              if (resolvedActiveCardProject) {
                setShowProjectSettingsModal(true)
              } else {
                setShowDashboardSettingsHub(true)
              }
            }}
            onOpenAgentPrompt={() => setShowAgentPromptHub(true)}
            onOpenAgentWorking={() => setShowAgentWorkingHub(true)}
            onOpenProjectObservability={() => {
              setObservabilityScope('project')
              setTabObservabilityTab('security')
              setTabObservabilityOpen(true)
            }}
            onOpenTabObservability={(initialTab = 'apis', scope = 'tab') => {
              setObservabilityScope(scope)
              setTabObservabilityTab(initialTab)
              setTabObservabilityOpen(true)
            }}
            onWidthChange={() => {
              const bounds = viewportBounds()
              if (topbarMode === 'browser' && activeCustomLinkId) {
                void window.api.profiles.updateBounds(bounds)
              }
            }}
          />
        </div>
      </div>

      {/* Centered Platform Control Modal (Channels 4-Tier Matrix, Schedules, Logs) */}
      {activeCardProject && controlModalSource && (
        <PlatformControlModal
          open={Boolean(controlModalSource)}
          project={activeCardProject}
          source={controlModalSource}
          onClose={() => {
            setControlModalSource(null)
            void window.api?.profiles?.setEmbedVisible?.(true)
          }}
          onSaved={() => {
            void useDashboardStore.getState().loadSnapshot()
            setToast('Platform settings saved.')
          }}
        />
      )}

      {/* Universal Passive API & Network Monitor Drawer (Ticket 06 & 07) */}
      <UniversalApiMonitorDrawer
        isOpen={apiDrawerState.isOpen}
        partitionKey={apiDrawerState.partitionKey || activePartitionKey}
        initialTab={apiDrawerState.tab}
        onClose={() => setApiDrawerState((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* 2-Field Instant Card Creation Modal (Ticket 02) */}
      <CreateCardModal
        isOpen={createCardModalOpen}
        profileId={activeProfileId || profiles[0]?.id || 'default'}
        onClose={() => setCreateCardModalOpen(false)}
        onCardCreated={async () => {
          setCreateCardModalOpen(false)
          await useDashboardStore.getState().loadSnapshot()
          setToast('New Project Card created.')
        }}
      />

      {/* Centered Dashboard Settings & Card Visibility Hub Modal */}
      {showDashboardSettingsHub ? (
        <DashboardSettingsHubView
          open={true}
          onClose={() => setShowDashboardSettingsHub(false)}
          projects={allProjectsList}
          activeProject={activeCardProject}
          onToggleCardVisibility={async (projectId, hide) => {
            const project = snapshot?.projects.find((p) => p.project.id === projectId)?.project
            if (!project) return
            await useDashboardStore.getState().upsertProject({
              ...project,
              dashboardRules: {
                ...(project.dashboardRules || {}),
                hideFromDashboard: hide
              }
            })
            await useDashboardStore.getState().loadSnapshot()
            setToast(hide ? 'Card hidden from dashboard' : 'Card visible on dashboard')
          }}
          onUpdateProjectRules={async (projectId, rules) => {
            const project = snapshot?.projects.find((p) => p.project.id === projectId)?.project
            if (!project) return
            await useDashboardStore.getState().upsertProject({
              ...project,
              dashboardRules: {
                ...(project.dashboardRules || {}),
                ...rules
              }
            })
            await useDashboardStore.getState().loadSnapshot()
            setToast('Dashboard rule updated')
          }}
          onResetProjectRules={async (projectId) => {
            const project = snapshot?.projects.find((p) => p.project.id === projectId)?.project
            if (!project) return
            await useDashboardStore.getState().upsertProject({
              ...project,
              dashboardRules: undefined
            })
            await useDashboardStore.getState().loadSnapshot()
            setToast('Reset card rules to global defaults')
          }}
        />
      ) : null}

      {/* Centered Agent Prompt & Persona Hub Modal */}
      <AgentPromptHubModal
        open={showAgentPromptHub}
        onClose={() => setShowAgentPromptHub(false)}
        projectName={activeCardProject?.name || activeCardProject?.teamName || 'Active Project'}
        projectClient={activeCardProject?.clientName}
        platform={activeAgentPlatform}
        agentName={activeAgentName}
        agentModel="Nemotron 3.5"
        initialSettings={activeProjectAgentSettings}
        onSavePrompt={handleSaveAgentPrompt}
        onResetPrompt={handleResetAgentPrompt}
      />

      {/* Centered Agent Working & Execution Logs Hub Modal */}
      <AgentWorkingHubModal
        open={showAgentWorkingHub}
        onClose={() => setShowAgentWorkingHub(false)}
        projectName={activeCardProject?.name || activeCardProject?.teamName || 'Active Project'}
        projectClient={activeCardProject?.clientName}
        platform={activeAgentPlatform}
        agentName={activeAgentName}
        agentModel="Nemotron 3.5"
      />

      {/* Centered Tab / Project Observability, APIs & Security Hub Modal */}
      {tabObservabilityOpen && (
        <TabObservabilityHubModal
          open={tabObservabilityOpen}
          initialTab={tabObservabilityTab}
          scope={observabilityScope}
          onClose={() => setTabObservabilityOpen(false)}
          platform={observabilityScope === 'project' ? undefined : activeAgentPlatform}
          currentUrl={activeViewUrl}
          tabTitle={resolvedActiveTabTitle}
          partitionKey={activePartitionKey}
          projectName={resolvedActiveCardProject?.name || resolvedActiveCardProject?.teamName || activeCardProject?.name || activeCardProject?.teamName}
          companyName={activeCompany?.name}
          connectionStatus={activeConnectionStatus}
          scheduleIntervalMinutes={activePlatformSource?.scheduleIntervalMinutes ?? 0.5}
          projectSources={resolvedActiveCardProject?.sources || []}
          projectCardId={resolvedActiveCardProject?.id}
        />
      )}

      {/* Centered Project Card Settings Hub Modal */}
      {showProjectSettingsModal && resolvedActiveCardProject && (
        <ProjectSettingsHubModal
          open={showProjectSettingsModal}
          project={resolvedActiveCardProject}
          activePlatform={activeAgentPlatform}
          onClose={() => setShowProjectSettingsModal(false)}
          onSaved={() => {
            setToast(`Settings updated for "${resolvedActiveCardProject.name}"`)
          }}
          onOpenDashboardRules={() => {
            setShowProjectSettingsModal(false)
            setShowDashboardSettingsHub(true)
          }}
        />
      )}

      <CommandPalette
        open={cmdkOpen && !locked}
        profiles={profiles}
        projects={commandPaletteProjects}
        onClose={() => setCmdkOpen(false)}
        onSelectProfile={(id) => {
          setShowObserverView(false)
          void handleSelectProfile(id)
        }}
        onSelectApp={(profileId, appId) => {
          setShowObserverView(false)
          handleSidebarSelectApp(profileId, appId)
        }}
        onOpenWorkspace={(profileId, appId, teamId) => {
          setShowObserverView(false)
          handleOpenWorkspace(profileId, appId, teamId)
        }}
        onOpenInSplit={(profileId, appId) => {
          if (!settings.splitViewEnabled) {
            setToast('Enable Split view in Settings first.')
            return
          }
          setShowObserverView(false)
          setSplitSecondary({ profileId, appId })
        }}
        onSelectProject={(projectId) => {
          setShowObserverView(false)
          useDashboardStore.getState().setCosmicNavigation('all', projectId)
          useDashboardStore.getState().openDashboard()
        }}
        onOpenSettings={() => {
          setUnifiedSettingsTab('general')
          setUnifiedSettingsOpen(true)
          void window.api?.logs?.logAction('ui', 'info', 'Opened Settings Hub')
        }}
        onLockApp={() => {
          void window.api.app.lock()
          void window.api?.logs?.logAction('sec', 'info', 'App locked by user command')
        }}
        onSyncAll={() => {
          void useDashboardStore.getState().syncNow()
          setToast('Syncing all project cards…')
          void window.api?.logs?.logAction('sync', 'info', 'Manual sync triggered for all projects')
        }}
        onOpenObserver={() => {
          setShowObserverView(true)
          void window.api?.logs?.logAction('nav', 'info', 'Opened Observer View')
        }}
      />

      {/* Unified Global Settings Hub: single source of truth for all global configs */}
      <UnifiedSettingsModal
        open={unifiedSettingsOpen && !locked}
        initialTab={unifiedSettingsTab}
        settings={settings}
        onClose={() => {
          setUnifiedSettingsOpen(false)
          void window.api?.logs?.logAction('ui', 'info', 'Closed Settings Hub')
        }}
        onChangeSettings={(patch) => {
          void window.api.app.setSettings(patch).then((s) => {
            setSettings(s)
            applyDocumentTheme(s.theme)
            applySidebarDensity(s.sidebarDensity)
            applySidebarWidth(s.sidebarWidth)
            if (!s.splitViewEnabled) setSplitSecondary(null)
            window.dispatchEvent(new CustomEvent('orbit:settings-changed', { detail: s }))
          })
        }}
        onClearAllProfiles={() => {
          void window.api.profiles.clearAll().then(async () => {
            useProfileStore.setState({
              profiles: [],
              activeProfileId: null,
              activeAppId: null
            })
            const s = await window.api.app.getSettings()
            setSettings(s)
          })
        }}
        onExportProfiles={() => {
          void window.api.profiles.exportMetadata().then((list) => {
            const blob = new Blob([JSON.stringify(list, null, 2)], {
              type: 'application/json'
            })
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = 'cosmic-profiles.json'
            a.click()
          })
        }}
        onImportProfiles={() => {
          const input = document.createElement('input')
          input.type = 'file'
          input.accept = 'application/json,.json'
          input.onchange = () => {
            const file = input.files?.[0]
            if (!file) return
            void file.text().then(async (text) => {
              const parsed = JSON.parse(text) as Profile[]
              const list = await window.api.profiles.importMetadata(parsed)
              useProfileStore.setState({ profiles: list })
              setToast(`Imported — ${list.length} profiles total (sessions still need sign-in).`)
            })
          }
          input.click()
        }}
        onAdminLogout={() => {
          void window.api.app.adminLogout().then(() => {
            setAdminAuthenticated(false)
            void window.api.profiles.setEmbedVisible(false)
          })
        }}
        onAddGoogleAccount={() => {
          setUnifiedSettingsOpen(false)
          setNewProfileModalOpen(true)
        }}
        onDeleteProfile={(id, deleteCards) => {
          void deleteProfile(id, deleteCards).then(async () => {
            const s = await window.api.app.getSettings()
            setSettings(s)
            await useDashboardStore.getState().loadSnapshot()
          })
        }}
        onSelectProfile={(id) => {
          setUnifiedSettingsOpen(false)
          void handleSelectProfile(id)
        }}
        onOpenCustomLink={(pId, link) => {
          setUnifiedSettingsOpen(false)
          void handleSelectCustomLink(pId, link)
        }}
      />

      <NewProfileModal
        open={newProfileModalOpen}
        onClose={() => {
          setNewProfileModalOpen(false)
          setInitialNewProfileEmail(null)
        }}
        onCreate={handleCreateAndAuthProfile}
        initialEmail={initialNewProfileEmail || undefined}
        showScopeSelector={settings.showProfileScopeSelector ?? false}
      />

      {platformSettings ? (
        <PlatformSettingsPanel
          open={true}
          profileId={platformSettings.profileId}
          appId={platformSettings.appId}
          onClose={() => setPlatformSettings(null)}
        />
      ) : null}

      {newProjectModalOpen ? (
        <NewProjectModal
          open={true}
          onClose={() => setNewProjectModalOpen(false)}
          onSuccess={(projectId) => {
            setNewProjectModalOpen(false)
            if (isBasicActive) {
              useDashboardStore.getState().setBasicNavigation(projectId, 'dashboard')
            } else {
              const p = useDashboardStore.getState().snapshot?.projects.find((proj) => proj.project.id === projectId)
              const pProfileId = p?.project.profileId || 'all'
              useDashboardStore.getState().setCosmicNavigation(pProfileId, projectId)
            }
            useProfileStore.getState().clearActiveApp()
          }}
          showLinkedAccounts={settings.showNewProjectLinkedAccounts ?? false}
        />
      ) : null}

      {addPlatformOpen ? (
        <AddPlatformPage
          open={true}
          onClose={() => setAddPlatformOpen(false)}
          initialProfileId={activeProfileId}
          onOpenProfilesHub={() => setAccountsModalOpen(true)}
          onNewProject={() => {
            useDashboardStore.getState().openDashboard()
            setNewProjectModalOpen(true)
          }}
          onNewProfile={() => setNewProfileModalOpen(true)}
        />
      ) : null}

      {/* Card Picker — Step 1 for Individual Profile "+ Website" */}
      {cardPickerOpen && activeProfileId ? (
        <CardPickerModal
          open={cardPickerOpen}
          profileId={activeProfileId}
          onClose={() => setCardPickerOpen(false)}
          onPickCard={(project) => {
            setCardPickerOpen(false)
            setCardAddProject(project)
          }}
        />
      ) : null}

      {/* Card Add Modal — Step 2 (isolated to selected project card) */}
      {cardAddProject ? (
        <CardAddModal
          open={true}
          project={cardAddProject}
          baseAppLayout={settings.baseAppLayout ?? 'standard'}
          onClose={() => setCardAddProject(null)}
          onSuccess={(msg) => {
            setToast(msg)
            setCardAddProject(null)
          }}
        />
      ) : null}

      {accountsModalOpen ? (
        <AccountsManagementModal
          open={true}
          onClose={() => setAccountsModalOpen(false)}
          onAddWebsite={() => {
            setAccountsModalOpen(false)
            setAddPlatformOpen(true)
          }}
          onNewProject={() => {
            setAccountsModalOpen(false)
            useDashboardStore.getState().openDashboard()
            setNewProjectModalOpen(true)
          }}
          onNewProfile={() => {
            setAccountsModalOpen(false)
            setNewProfileModalOpen(true)
          }}
          onSelectProfile={(id) => void handleSelectProfile(id)}
          onOpenCustomLink={(pId, link) => void handleSelectCustomLink(pId, link)}
          onOpenObserver={() => setShowObserverView(true)}
        />
      ) : null}

      <DeleteConfirmNoticeModal
        open={Boolean(sidebarDeleteTarget)}
        onClose={() => setSidebarDeleteTarget(null)}
        target={sidebarDeleteTarget ? { type: 'profile', profile: sidebarDeleteTarget } : null}
        onConfirmProfileDelete={async (profileId, deleteCards) => {
          await deleteProfile(profileId, deleteCards)
          const s = await window.api.app.getSettings()
          setSettings(s)
          await useDashboardStore.getState().loadSnapshot()
          setSidebarDeleteTarget(null)
        }}
      />

      {showOnboarding && !locked ? (
        <div className="onboarding-backdrop">
          <div className="onboarding-card">
            <h2>Welcome</h2>
            <ol>
              <li>Enter a Google email and continue.</li>
              <li>Finish password + 2SV in the Chrome pane.</li>
              <li>Open Slack, Teams, or WhatsApp under the profile.</li>
            </ol>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                localStorage.setItem('onboardingDone', '1')
                setShowOnboarding(false)
              }}
            >
              Got it
            </button>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div
          className="app-toast"
          role="status"
          onClick={() => setToast(null)}
          title="Click to dismiss"
        >
          <span className="app-toast-text">{toast}</span>
          <button
            type="button"
            className="app-toast-close"
            onClick={(e) => {
              e.stopPropagation()
              setToast(null)
            }}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      ) : null}

      {locked ? (
        <LockOverlay
          unlocking={unlocking}
          onUnlock={() => {
            setUnlocking(true)
            void window.api.app.unlock().finally(() => setUnlocking(false))
          }}
        />
      ) : null}
    </>
  )
}

export default App
