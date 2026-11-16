import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { AppSettings } from '../../shared/ipc-contract'
import { DEFAULT_APP_SETTINGS } from '../../shared/ipc-contract'
import type { AppId } from '../../shared/types'
import { AdminLoginOverlay } from './components/AdminLoginOverlay'
import { SidebarContainer } from './layout/SidebarContainer'
import { useDashboardStore } from './hooks/useDashboard'
import type { ProfileDeleteTarget } from './components/dashboard/DeleteConfirmNoticeModal'
import type { SettingsTabKey } from './components/dashboard/UnifiedSettingsModal'
import type { DashboardProject, ProfileHub, ProjectSource } from '../../shared/dashboard-contract'
import type { Company } from '../../shared/company-contract'
import { OmniboxBar } from './components/browser/OmniboxBar'
import { RightTabActionSidebar } from './platforms/components/RightTabActionSidebar'
import { useProfileStore } from './hooks/useProfiles'
import {
  applyAppBrandTheme,
  applyDocumentTheme,
  applySidebarDensity,
  applySidebarWidth,
  resetWorkspaceTheme
} from './lib/workspace-theme'
import { splitBounds, viewportBounds } from './layout/AppGeometry'
import { useAppBootstrap } from './layout/useAppBootstrap'
import { useAppNavigation } from './layout/useAppNavigation'
import { useCardOmnibox } from './layout/useCardOmnibox'
import { pickControlProject, platformControlFor, splitAvailableFor } from './layout/platform-control'
import { useTopbarMenuStore } from './lib/topbar-menu-store'
import { AppViewRouter } from './layout/AppViewRouter'
import { ModalOrchestrator } from './layout/ModalOrchestrator'
import { ProjectCardLogsModal } from './components/dashboard/ProjectCardLogsModal'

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
  const [showProjectCardLogsModal, setShowProjectCardLogsModal] = useState(false)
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
  const [sidebarPanelMode, setSidebarPanelMode] = useState<'projects' | 'xomni'>('projects')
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
    loadProfiles,
    deleteProfile,
    clearStuckAuth,
    activateProfile,
    selectApp,
    openWorkspace,
    pinFromAvailable,
    unpinWorkspace,
    applyProfileUpdate,
    applySessionStatus
  } = useProfileStore(
    useShallow((s) => ({
      profiles: s.profiles,
      activeProfileId: s.activeProfileId,
      activeAppId: s.activeAppId,
      loadProfiles: s.loadProfiles,
      deleteProfile: s.deleteProfile,
      clearStuckAuth: s.clearStuckAuth,
      activateProfile: s.activateProfile,
      selectApp: s.selectApp,
      openWorkspace: s.openWorkspace,
      pinFromAvailable: s.pinFromAvailable,
      unpinWorkspace: s.unpinWorkspace,
      applyProfileUpdate: s.applyProfileUpdate,
      applySessionStatus: s.applySessionStatus
    }))
  )

  const refreshSettings = useCallback(async () => {
    const s = await window.api.app.getSettings()
    setSettings(s)
    applyDocumentTheme(s.theme)
    applySidebarDensity(s.sidebarDensity)
    applySidebarWidth(s.sidebarWidth)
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

  useAppBootstrap({
    adminAuthenticated,
    setAdminConfigured,
    setAdminAuthenticated,
    setAdminEnvPathHint,
    setAdminReady,
    setCompanies,
    setActiveCompany,
    setApiDrawerState,
    settings,
    setSettings,
    applySessionStatus,
    applyProfileUpdate,
    activateProfile,
    selectApp,
    setStatusLine,
    lastAppByProfile,
    setUnreadCounts,
    setLocked,
    showToast,
    openWorkspace,
    loadProfiles,
    clearStuckAuth,
    refreshSettings
  })

  useEffect(() => {
    sidebarCollapsedRef.current = settings.sidebarCollapsed
  }, [settings.sidebarCollapsed])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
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

  const authPhase: any = googleSigningIn
    ? 'google'
    : slackSigningIn
      ? 'slack'
      : localAuthPhase

  const browserAuthBusy = authPhase === 'google' || authPhase === 'slack'
  const cosmicLevel1 = useDashboardStore((s) => s.cosmicLevel1)
  const cosmicSelectedCardId = useDashboardStore((s) => s.cosmicSelectedCardId)
  const snapshot = useDashboardStore((s) => s.snapshot)
  const basicActiveTab = useDashboardStore((s) => s.basicActiveTab)
  const splitMode = useDashboardStore((s) => s.splitMode)
  const dashboardOpen = useDashboardStore((s) => s.dashboardOpen)
  const rightControlSidebarOpen = useDashboardStore((s) => s.rightControlSidebarOpen)
  const setRightControlSidebarOpen = useDashboardStore((s) => s.setRightControlSidebarOpen)

  const isCosmicActive = settings.sidebarLook === 'new-cosmic'
  const isMinimalActive = settings.sidebarLook === 'minimal'
  const isBasicActive = settings.sidebarLook === 'basic'
  const isCosmicOrMinimal = isCosmicActive || isMinimalActive || isBasicActive
  const showCosmicCard = Boolean(isCosmicOrMinimal && cosmicSelectedCardId && !browserAuthBusy)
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

  const {
    setSidebarCollapsed,
    handleAddGoogle,
    handleSidebarResizeStart,
    handleSelectProfile,
    handleSelectCustomLink,
    handleSidebarSelectApp,
    handleCreateAndAuthProfile,
    handleCancelChrome,
    handleOpenWorkspace
  } = useAppNavigation({
    adminAuthenticated,
    settings,
    setSettings,
    sidebarCollapsedRef,
    toastTimerRef,
    showToast,
    setToast,
    showCosmicCard,
    activeProfileId,
    activeCompanyId: activeCompany?.id,
    setActiveCustomLinkId,
    setLocalAuthPhase,
    setStatusLine,
    lastAppByProfile,
    setUnifiedSettingsTab,
    setUnifiedSettingsOpen,
    unifiedSettingsOpen,
    setCmdkOpen,
    cmdkOpen,
    showObserverView,
    setShowObserverView,
    browserAuthBusy,
    localAuthPhase,
    locked,
    email,
    setEmail,
    setInitialNewProfileEmail,
    setNewProfileModalOpen
  })

  const {
    topbarMode,
    setTopbarMode,
    isNewTab,
    setIsNewTab,
    tabs,
    activeTabId,
    isDashboardActive,
    activeAgentPlatform,
    activePlatformSource,
    activeConnectionStatus,
    activePartitionKey,
    activeAgentName,
    activeViewUrl,
    resolvedActiveTabTitle,
    activeProjectAgentSettings,
    handleSaveAgentPrompt,
    handleResetAgentPrompt,
    handleSelectTab,
    handleCloseTab,
    handleNewTab,
    handleOmniboxNavigate,
    handleSelectProjectFromNavbar,
    handleCreateCompany,
    allProjectsList,
    companyProfiles,
    projectsList,
    handleRenameProject,
    pinnedProjects,
    handleSelectPinnedProject,
    projectCardTabs,
    cardSettingsTab
  } = useCardOmnibox({
    companies,
    setCompanies,
    activeCompany,
    setActiveCompany,
    profiles,
    activeProfileId,
    activeAppId,
    activeCardProject,
    resolvedActiveCardProject,
    basicActiveTab,
    showDashboard,
    settings,
    setToast,
    setShowCompanyObservability,
    setActiveHub,
    setSidebarPanelMode,
    activeCustomLinkId,
    setActiveCustomLinkId
  })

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

  const handleOpenPlatformControl = useCallback(() => {
    if (activePlatformSource) {
      void window.api?.profiles?.setEmbedVisible?.(false)
      setControlModalSource(activePlatformSource)
    } else {
      setRightControlSidebarOpen((prev) => !prev)
    }
  }, [activePlatformSource, setRightControlSidebarOpen])

  const activePlatformControl = useMemo(() => {
    const hasProject = Boolean(pickControlProject(activeCardProject, resolvedActiveCardProject))
    const control = platformControlFor({ topbarMode, hasProject, basicActiveTab })
    return control ? { ...control, onClick: handleOpenPlatformControl } : undefined
  }, [topbarMode, activeCardProject, resolvedActiveCardProject, basicActiveTab, handleOpenPlatformControl])

  const showEmbed = Boolean(
    !showObserverView &&
    !showDashboard &&
    !showCosmicCard &&
    adminAuthenticated &&
    activeProfileId &&
    activeAppId &&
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

  const topbarMenuOpen = useTopbarMenuStore((s) => s.open) // a top-bar dropdown is open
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
    createCardModalOpen ||
    topbarMenuOpen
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

  const splitOn = Boolean(
    settings.splitViewEnabled &&
      splitSecondary &&
      activeProfileId &&
      activeAppId &&
      (splitSecondary.profileId !== activeProfileId || splitSecondary.appId !== activeAppId)
  )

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

  const handleAuthDockBounds = useCallback(() => {
    const bounds = viewportBounds()
    void window.api.profiles.syncChromeEmbedBounds(bounds)
  }, [])

  const handleBoundsChange = useCallback(() => {
    const bounds = viewportBounds()
    if (topbarMode === 'browser' && activeCustomLinkId) {
      void window.api.profiles.updateBounds(bounds)
    } else if (activeProfileId && activeAppId && showEmbed && !splitOn) {
      void window.api.profiles.updateBounds(bounds)
    }
  }, [topbarMode, activeCustomLinkId, activeProfileId, activeAppId, showEmbed, splitOn])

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
          showProjectCards={(settings as any).showProjectCards ?? true}
          onRenameProject={handleRenameProject}
          splitMode={splitMode}
          onCycleSplitMode={() => {
            const nextMode = splitMode === 'normal' ? 'split' : splitMode === 'split' ? 'agent' : 'normal'
            useDashboardStore.getState().setSplitMode(nextMode)
          }}
          splitAvailable={splitAvailableFor(topbarMode, Boolean(pickControlProject(activeCardProject, resolvedActiveCardProject)), Boolean(splitSecondary))}
        />

        <div className="app-body flex flex-1 w-full h-[calc(100vh-76px)] overflow-hidden relative">
          <SidebarContainer
            settings={settings}
            setSettings={setSettings}
            sidebarPanelMode={sidebarPanelMode}
            setSidebarPanelMode={setSidebarPanelMode}
            setSidebarCollapsed={setSidebarCollapsed}
            companyProfiles={companyProfiles}
            profiles={profiles}
            activeProfileId={activeProfileId}
            activeAppId={activeAppId}
            unreadCounts={unreadCounts}
            statusLine={statusLine}
            email={email}
            browserAuthBusy={browserAuthBusy}
            localAuthPhase={localAuthPhase}
            handleCancelChrome={handleCancelChrome}
            setEmail={setEmail}
            handleAddGoogle={handleAddGoogle}
            handleSelectProfile={handleSelectProfile}
            handleSidebarSelectApp={handleSidebarSelectApp}
            handleOpenWorkspace={handleOpenWorkspace}
            pinFromAvailable={pinFromAvailable}
            unpinWorkspace={unpinWorkspace}
            applyProfileUpdate={applyProfileUpdate}
            setSplitSecondary={setSplitSecondary}
            loadProfiles={loadProfiles}
            setUnifiedSettingsTab={setUnifiedSettingsTab}
            setUnifiedSettingsOpen={setUnifiedSettingsOpen}
            setPlatformSettings={setPlatformSettings}
            setAddPlatformOpen={setAddPlatformOpen}
            setNewProfileModalOpen={setNewProfileModalOpen}
            setSidebarDeleteTarget={setSidebarDeleteTarget}
            setShowObserverView={setShowObserverView}
            activeCustomLinkId={activeCustomLinkId}
            handleSelectCustomLink={handleSelectCustomLink}
            setCardPickerOpen={setCardPickerOpen}
            setNewProjectModalOpen={setNewProjectModalOpen}
            setAccountsModalOpen={setAccountsModalOpen}
            setToast={setToast}
            activeCardProject={activeCardProject}
            setControlModalSource={setControlModalSource}
            setTopbarMode={setTopbarMode}
            setShowCompanyObservability={setShowCompanyObservability}
            setActiveHub={setActiveHub}
            handleSidebarResizeStart={handleSidebarResizeStart}
            snapshot={snapshot}
          />

          <AppViewRouter
            splitOn={splitOn}
            browserAuthBusy={browserAuthBusy}
            authPhase={authPhase}
            handleAuthDockBounds={handleAuthDockBounds}
            handleCancelChrome={handleCancelChrome}
            whatsappSigningIn={whatsappSigningIn}
            showCompanyObservability={showCompanyObservability}
            activeCompany={activeCompany}
            companyProfiles={companyProfiles}
            projectsList={projectsList}
            setShowCompanyObservability={setShowCompanyObservability}
            setTopbarMode={setTopbarMode}
            activeHub={activeHub}
            activeProfile={activeProfile}
            setActiveHub={setActiveHub}
            topbarMode={topbarMode}
            isNewTab={isNewTab}
            handleOmniboxNavigate={handleOmniboxNavigate}
            setCreateCardModalOpen={setCreateCardModalOpen}
            handleBoundsChange={handleBoundsChange}
            showObserverView={showObserverView}
            setShowObserverView={setShowObserverView}
            showCosmicCard={showCosmicCard}
            sidebarLook={settings.sidebarLook ?? 'new-cosmic'}
            showDashboard={showDashboard}
            showEmbed={showEmbed}
            basicActiveTab={basicActiveTab}
          />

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
            onOpenProjectCardLogs={() => setShowProjectCardLogsModal(true)}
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

      <ModalOrchestrator
        activeCardProject={activeCardProject}
        controlModalSource={controlModalSource}
        setControlModalSource={setControlModalSource}
        setToast={setToast}
        apiDrawerState={apiDrawerState}
        setApiDrawerState={setApiDrawerState}
        activePartitionKey={activePartitionKey}
        createCardModalOpen={createCardModalOpen}
        setCreateCardModalOpen={setCreateCardModalOpen}
        activeProfileId={activeProfileId}
        profiles={profiles}
        showDashboardSettingsHub={showDashboardSettingsHub}
        setShowDashboardSettingsHub={setShowDashboardSettingsHub}
        allProjectsList={allProjectsList}
        snapshot={snapshot}
        showAgentPromptHub={showAgentPromptHub}
        setShowAgentPromptHub={setShowAgentPromptHub}
        activeAgentPlatform={activeAgentPlatform}
        activeAgentName={activeAgentName}
        activeProjectAgentSettings={activeProjectAgentSettings}
        handleSaveAgentPrompt={handleSaveAgentPrompt}
        handleResetAgentPrompt={handleResetAgentPrompt}
        showAgentWorkingHub={showAgentWorkingHub}
        setShowAgentWorkingHub={setShowAgentWorkingHub}
        tabObservabilityOpen={tabObservabilityOpen}
        setTabObservabilityOpen={setTabObservabilityOpen}
        tabObservabilityTab={tabObservabilityTab}
        observabilityScope={observabilityScope}
        activeViewUrl={activeViewUrl}
        resolvedActiveTabTitle={resolvedActiveTabTitle}
        resolvedActiveCardProject={resolvedActiveCardProject}
        activeCompany={activeCompany}
        setActiveCompany={setActiveCompany}
        loadProfiles={loadProfiles}
        activeConnectionStatus={activeConnectionStatus}
        activePlatformSource={activePlatformSource}
        showProjectSettingsModal={showProjectSettingsModal}
        setShowProjectSettingsModal={setShowProjectSettingsModal}
        cmdkOpen={cmdkOpen}
        setCmdkOpen={setCmdkOpen}
        locked={locked}
        commandPaletteProjects={commandPaletteProjects}
        setShowObserverView={setShowObserverView}
        handleSelectProfile={handleSelectProfile}
        handleSidebarSelectApp={handleSidebarSelectApp}
        handleOpenWorkspace={handleOpenWorkspace}
        settings={settings}
        setSplitSecondary={setSplitSecondary}
        unifiedSettingsOpen={unifiedSettingsOpen}
        setUnifiedSettingsOpen={setUnifiedSettingsOpen}
        unifiedSettingsTab={unifiedSettingsTab}
        setUnifiedSettingsTab={setUnifiedSettingsTab}
        setSettings={setSettings}
        deleteProfile={deleteProfile}
        setAdminAuthenticated={setAdminAuthenticated}
        newProfileModalOpen={newProfileModalOpen}
        setNewProfileModalOpen={setNewProfileModalOpen}
        initialNewProfileEmail={initialNewProfileEmail}
        setInitialNewProfileEmail={setInitialNewProfileEmail}
        handleCreateAndAuthProfile={handleCreateAndAuthProfile}
        platformSettings={platformSettings}
        setPlatformSettings={setPlatformSettings}
        newProjectModalOpen={newProjectModalOpen}
        setNewProjectModalOpen={setNewProjectModalOpen}
        isBasicActive={isBasicActive}
        addPlatformOpen={addPlatformOpen}
        setAddPlatformOpen={setAddPlatformOpen}
        accountsModalOpen={accountsModalOpen}
        setAccountsModalOpen={setAccountsModalOpen}
        cardPickerOpen={cardPickerOpen}
        setCardPickerOpen={setCardPickerOpen}
        cardAddProject={cardAddProject}
        setCardAddProject={setCardAddProject}
        sidebarDeleteTarget={sidebarDeleteTarget}
        setSidebarDeleteTarget={setSidebarDeleteTarget}
        showOnboarding={showOnboarding}
        setShowOnboarding={setShowOnboarding}
        handleSelectCustomLink={handleSelectCustomLink}
        unlocking={unlocking}
        setUnlocking={setUnlocking}
      />

      <ProjectCardLogsModal
        open={showProjectCardLogsModal}
        onClose={() => setShowProjectCardLogsModal(false)}
        projectId={resolvedActiveCardProject?.id || activeCardProject?.id}
        projectName={resolvedActiveCardProject?.name || activeCardProject?.name}
      />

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
    </>
  )
}

export default App
