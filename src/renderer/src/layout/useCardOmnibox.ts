import { useCallback, useMemo, useState, useEffect } from 'react'
import type { Company } from '../../../shared/company-contract'
import type { Profile, AppId } from '../../../shared/types'
import type { DashboardProject, ProjectSource } from '../../../shared/dashboard-contract'
import type { AgentPromptConfig, ProjectAgentPromptSettings } from '../../../shared/agent-audit-types'
import type { AppSettings } from '../../../shared/ipc-contract'
import type { BrowserTab, ProjectCardTabItem } from '../components/browser/OmniboxBar'
import { getBaseLayoutItems } from '../../../shared/base-app-presets'
import { useDashboardStore } from '../hooks/useDashboard'
import { useProfileStore } from '../hooks/useProfiles'
import { viewportBounds } from './AppGeometry'
import { pinnedProjectsFor, selectProjectFromNavbar, visibleNavbarProjects } from './navbar-project'

export interface UseCardOmniboxProps {
  companies: Company[]
  setCompanies: React.Dispatch<React.SetStateAction<Company[]>>
  activeCompany: Company | null
  setActiveCompany: (c: Company | null) => void
  profiles: Profile[]
  activeProfileId: string | null
  activeAppId: AppId | null
  activeCardProject: DashboardProject | null
  resolvedActiveCardProject: DashboardProject | null
  basicActiveTab: string | null
  showDashboard: boolean
  settings: AppSettings
  setToast: (msg: string | null, ms?: number) => void
  setShowCompanyObservability: (show: boolean) => void
  setActiveHub: (hub: any) => void
  setSidebarPanelMode: (mode: 'projects' | 'xomni') => void
  activeCustomLinkId: string | null
  setActiveCustomLinkId: (id: string | null) => void
}

export function useCardOmnibox({
  companies,
  setCompanies,
  activeCompany,
  setActiveCompany,
  profiles,
  activeProfileId,
  activeAppId: _activeAppId,
  activeCardProject,
  resolvedActiveCardProject,
  basicActiveTab,
  showDashboard,
  settings,
  setToast,
  setShowCompanyObservability,
  setActiveHub,
  setSidebarPanelMode,
  activeCustomLinkId: _activeCustomLinkId,
  setActiveCustomLinkId
}: UseCardOmniboxProps) {
  const [topbarMode, setTopbarMode] = useState<'card' | 'browser'>('card')
  const [isNewTab, setIsNewTab] = useState(false)
  const [browserUrl, setBrowserUrl] = useState('')
  const [tabs, setTabs] = useState<BrowserTab[]>([
    { id: 'tab_start', title: 'New Tab', url: '' }
  ])
  const [activeTabId, setActiveTabId] = useState('tab_start')

  const snapshot = useDashboardStore((s) => s.snapshot)

  useEffect(() => {
    const cosmicSelectedCardId = useDashboardStore.getState().cosmicSelectedCardId
    if (cosmicSelectedCardId) {
      setTopbarMode('card')
    }
  }, [])

  const isDashboardActive = Boolean(
    topbarMode === 'card' && (basicActiveTab === 'dashboard' || showDashboard)
  )

  const activeAgentPlatform = useMemo(() => {
    if (isDashboardActive) return 'dashboard'
    if (topbarMode === 'browser') return 'web'
    if (basicActiveTab === 'slack') return 'slack'
    if (basicActiveTab === 'teams' || basicActiveTab === 'c:teams') return 'teams'
    if (basicActiveTab === 'whatsapp' || basicActiveTab === 'c:whatsapp') return 'whatsapp'
    if (basicActiveTab?.startsWith('c:link:') || basicActiveTab?.startsWith('c:preset:')) return 'web'
    return 'web'
  }, [isDashboardActive, topbarMode, basicActiveTab])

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

  const activeConnectionStatus: 'connected' | 'reconnecting' | 'dormant' | 'paused' = isPlatformConnected
    ? 'connected'
    : 'dormant'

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

  const activeViewUrl = useMemo(() => {
    if (topbarMode === 'browser') {
      const activeTab = tabs.find((t) => t.id === activeTabId)
      return activeTab?.url || ''
    }
    if (activeCardProject) {
      if (basicActiveTab === 'slack') return 'https://app.slack.com/client'
      if (basicActiveTab === 'teams' || basicActiveTab === 'c:teams') return 'https://teams.microsoft.com/v2/'
      if (basicActiveTab === 'whatsapp' || basicActiveTab === 'c:whatsapp') return 'https://web.whatsapp.com'
      if (basicActiveTab?.startsWith('c:link:') || basicActiveTab?.startsWith('c:preset:')) {
        const item = getBaseLayoutItems(settings.baseAppLayout)
          .find((it) => it.id === basicActiveTab)
        return item?.url || `https://${basicActiveTab}`
      }
      if (isDashboardActive) return `cosmic://${activeCardProject.name || 'project'}/dashboard`
      return `cosmic://${activeCardProject.name || 'project'}/${basicActiveTab}`
    }
    return browserUrl
  }, [topbarMode, tabs, activeTabId, activeCardProject, basicActiveTab, isDashboardActive, browserUrl, settings.baseAppLayout])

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

  const activeProjectAgentSettings: ProjectAgentPromptSettings | null = useMemo(() => {
    if (!activeCardProject?.dashboardRules?.agentPrompts) return null
    return (activeCardProject.dashboardRules.agentPrompts as any)[activeAgentPlatform] || null
  }, [activeCardProject, activeAgentPlatform])

  const handleSaveAgentPrompt = useCallback(
    async (config: AgentPromptConfig): Promise<void> => {
      if (!activeCardProject) {
        setToast('No active project selected')
        return
      }
      const currentRules = activeCardProject.dashboardRules || {}
      const currentPrompts = (currentRules.agentPrompts || {}) as Record<string, any>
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
          agentPrompts: nextPrompts as any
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
    const currentPrompts = { ...((currentRules.agentPrompts || {}) as Record<string, any>) }
    delete currentPrompts[activeAgentPlatform]
    await useDashboardStore.getState().upsertProject({
      ...activeCardProject,
      dashboardRules: {
        ...currentRules,
        agentPrompts: Object.keys(currentPrompts).length > 0 ? (currentPrompts as any) : undefined
      }
    })
    await useDashboardStore.getState().loadSnapshot()
    const platformLabel =
      activeAgentPlatform === 'dashboard' ? 'Dashboard AI' : `${activeAgentPlatform.toUpperCase()} Agent`
    setToast(`Reset ${platformLabel} settings to defaults for ${activeCardProject.name}`)
  }, [activeCardProject, activeAgentPlatform, setToast])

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
  }, [tabs, activeProfileId, profiles, setShowCompanyObservability, setActiveHub, setActiveCustomLinkId])

  const handleCloseTab = useCallback((id: string) => {
    setTabs((prev) => {
      const next = prev.filter((t) => t.id !== id)
      if (next.length === 0) {
        const fallback: BrowserTab = { id: 'tab_start', title: 'New Tab', url: '' }
        setActiveTabId(fallback.id)
        setIsNewTab(true)
        setBrowserUrl('')
        return [fallback]
      }
      if (activeTabId === id) {
        const last = next[next.length - 1]
        setActiveTabId(last.id)
        setIsNewTab(!last.url)
        setBrowserUrl(last.url)
      }
      return next
    })
  }, [activeTabId])

  const handleNewTab = useCallback(() => {
    const newId = `tab_${Date.now()}`
    setTabs((prev) => [...prev, { id: newId, title: 'New Tab', url: '' }])
    setActiveTabId(newId)
    setIsNewTab(true)
    setBrowserUrl('')
    setTopbarMode('browser')
    setShowCompanyObservability(false)
    setActiveHub(null)
    void window.api?.profiles?.setEmbedVisible?.(false)
    void window.api?.profiles?.clearCardSlackEmbed?.()
  }, [setShowCompanyObservability, setActiveHub])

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
        if (path.startsWith('slack') || path.startsWith('teams') || path.startsWith('whatsapp')) {
          const plat = path.startsWith('slack') ? 'slack' : path.startsWith('teams') ? 'teams' : 'whatsapp'
          setTopbarMode('card')
          setIsNewTab(false)
          setShowCompanyObservability(false)
          setActiveHub(null)
          if (activeCardProject) {
            useDashboardStore.getState().setBasicNavigation(activeCardProject.id, plat)
          }
          return
        }
      }

      const targetUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`
      setBrowserUrl(targetUrl)
      setIsNewTab(false)
      setTopbarMode('browser')
      setShowCompanyObservability(false)
      setActiveHub(null)

      let hostname = targetUrl
      try {
        hostname = new URL(targetUrl).hostname.replace('www.', '')
      } catch {
        // ignore
      }

      setTabs((prev) =>
        prev.map((t) =>
          t.id === activeTabId ? { ...t, url: targetUrl, title: hostname || 'Browser Tab' } : t
        )
      )

      const targetProfileId = activeProfileId || profiles[0]?.id || 'default'
      const bounds = viewportBounds()
      void window.api?.profiles?.setEmbedVisible?.(true)
      void window.api.profiles.activateCustomLink(targetProfileId, activeTabId, targetUrl, bounds)
      setActiveCustomLinkId(activeTabId)
      useProfileStore.setState({ activeProfileId: targetProfileId, activeAppId: null })
    },
    [activeTabId, activeCardProject, activeProfileId, profiles, setShowCompanyObservability, setActiveHub, setActiveCustomLinkId]
  )

  const handleSelectProjectFromNavbar = useCallback((projectId: string) => {
    setTopbarMode('card')
    setIsNewTab(false)
    setShowCompanyObservability(false)
    setActiveHub(null)
    const p = snapshot?.projects.find((proj) => proj.project.id === projectId)
    const pProfileId = p?.project.profileId || 'all'
    selectProjectFromNavbar(projectId, pProfileId)
  }, [snapshot, setShowCompanyObservability, setActiveHub])

  const handleCreateCompany = useCallback(async (name: string) => {
    if (!name.trim()) return
    const company = await window.api.company.create(name.trim())
    setCompanies((prev) => [...prev, company])
    setActiveCompany(company)
    setToast(`Company "${company.name}" created`)
  }, [setCompanies, setActiveCompany, setToast])

  const allProjectsList = useMemo(() => {
    if (!snapshot?.projects) return []
    return visibleNavbarProjects(snapshot.projects.map((p) => (p as any).project ?? p) as DashboardProject[], activeCompany, companies)
  }, [snapshot, activeCompany, companies])

  const companyProfiles = useMemo(() => {
    if (!activeCompany) return profiles
    const firstCompanyId = companies[0]?.id
    return profiles.filter((p) =>
      p.companyId ? p.companyId === activeCompany.id : activeCompany.id === firstCompanyId
    )
  }, [profiles, activeCompany, companies])

  const projectsList = useMemo(() => {
    if (!snapshot?.projects) return []
    const all = snapshot.projects.map((p) => (p as any).project ?? p) as DashboardProject[]
    if (!activeCompany) return all
    const firstCompanyId = companies[0]?.id
    return all.filter((p) =>
      p.companyId ? p.companyId === activeCompany.id : activeCompany.id === firstCompanyId
    )
  }, [snapshot, activeCompany, companies])

  const handleRenameProject = useCallback(async (projectId: string, newName: string) => {
    const proj = projectsList.find((p) => p.id === projectId)
    if (proj) {
      await useDashboardStore.getState().upsertProject({ ...proj, name: newName })
    }
  }, [projectsList])

  const pinnedProjects = useMemo(() => pinnedProjectsFor(projectsList, snapshot?.pinnedOrder), [projectsList, snapshot?.pinnedOrder])

  const handleSelectPinnedProject = useCallback((projectId: string) => {
    handleSelectProjectFromNavbar(projectId)
  }, [handleSelectProjectFromNavbar])

  const projectCardTabs = useMemo<ProjectCardTabItem[]>(() => {
    if (!activeCardProject) return []
    const showAi = settings.sidebarLook !== 'basic'
    const appLayout = settings.baseAppLayout

    const tabsList: ProjectCardTabItem[] = []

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
  }, [activeCardProject, topbarMode, basicActiveTab, profiles, settings.sidebarLook, settings.baseAppLayout, setShowCompanyObservability, setActiveHub, setSidebarPanelMode])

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
  }, [activeCardProject, topbarMode, basicActiveTab, setShowCompanyObservability, setActiveHub])

  return {
    topbarMode,
    setTopbarMode,
    isNewTab,
    setIsNewTab,
    browserUrl,
    setBrowserUrl,
    tabs,
    setTabs,
    activeTabId,
    setActiveTabId,
    isDashboardActive,
    activeAgentPlatform,
    activePlatformSource,
    isPlatformConnected,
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
  }
}
