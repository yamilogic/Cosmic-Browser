import React from 'react'
import type { AppId, Profile } from '../../../shared/types'
import type { AppSettings } from '../../../shared/ipc-contract'
import type { DashboardProject, ProjectSource } from '../../../shared/dashboard-contract'
import type { ProfileDeleteTarget } from '../components/dashboard/DeleteConfirmNoticeModal'
import { ProfileSidebar } from '../components/ProfileSidebar'
import DashboardRail from '../components/dashboard/DashboardRail'
import { XomniSidebarPanel } from '../components/dashboard/XomniSidebarPanel'
import { useDashboardStore } from '../hooks/useDashboard'
import { useProfileStore } from '../hooks/useProfiles'
import { applySidebarWidth } from '../lib/workspace-theme'
import { modKey } from '../lib/shortcut-label'

export interface SidebarContainerProps {
  settings: AppSettings
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>
  sidebarPanelMode: 'projects' | 'xomni'
  setSidebarPanelMode: (mode: 'projects' | 'xomni') => void
  setSidebarCollapsed: (collapsed: boolean) => void
  companyProfiles: Profile[]
  profiles: Profile[]
  activeProfileId: string | null
  activeAppId: AppId | null
  unreadCounts: Record<string, number>
  statusLine: string
  email: string
  browserAuthBusy: boolean
  localAuthPhase: 'google' | 'slack' | null
  handleCancelChrome: () => void
  setEmail: (email: string) => void
  handleAddGoogle: () => void
  handleSelectProfile: (id: string | null) => void
  handleSidebarSelectApp: (profileId: string, appId: AppId) => void
  handleOpenWorkspace: (profileId: string, appId: AppId, teamId: string) => void
  pinFromAvailable: (pId: string, aId: AppId, tId: string) => Promise<any>
  unpinWorkspace: (pId: string, aId: AppId, tId: string) => Promise<any>
  applyProfileUpdate: (profile: Profile) => void
  loadProfiles: () => Promise<void>
  setSplitSecondary: (split: { profileId: string; appId: AppId } | null) => void
  setUnifiedSettingsTab: (tab: any) => void
  setUnifiedSettingsOpen: (open: boolean) => void
  setPlatformSettings: (s: { profileId: string; appId: AppId } | null) => void
  setAddPlatformOpen: (open: boolean) => void
  setNewProfileModalOpen: (open: boolean) => void
  setSidebarDeleteTarget: (target: ProfileDeleteTarget | null) => void
  setShowObserverView: (show: boolean) => void
  activeCustomLinkId: string | null
  handleSelectCustomLink: (pId: string, link: any) => void
  setCardPickerOpen: (open: boolean) => void
  setNewProjectModalOpen: (open: boolean) => void
  setAccountsModalOpen: (open: boolean) => void
  setToast: (msg: string | null) => void
  activeCardProject: DashboardProject | null
  setControlModalSource: (source: ProjectSource | null) => void
  setTopbarMode: (mode: 'card' | 'browser') => void
  setShowCompanyObservability: (show: boolean) => void
  setActiveHub: (hub: any) => void
  handleSidebarResizeStart: (e: React.PointerEvent<HTMLDivElement>) => void
  snapshot: any
}

export function SidebarContainer({
  settings,
  setSettings,
  sidebarPanelMode,
  setSidebarPanelMode,
  setSidebarCollapsed,
  companyProfiles,
  profiles,
  activeProfileId,
  activeAppId,
  unreadCounts,
  statusLine,
  email,
  browserAuthBusy,
  localAuthPhase,
  handleCancelChrome,
  setEmail,
  handleAddGoogle,
  handleSelectProfile,
  handleSidebarSelectApp,
  handleOpenWorkspace,
  pinFromAvailable,
  unpinWorkspace,
  applyProfileUpdate,
  setSplitSecondary,
  setUnifiedSettingsTab,
  setUnifiedSettingsOpen,
  setPlatformSettings,
  setAddPlatformOpen,
  setNewProfileModalOpen,
  setSidebarDeleteTarget,
  setShowObserverView,
  activeCustomLinkId,
  handleSelectCustomLink,
  setCardPickerOpen: _setCardPickerOpen,
  setNewProjectModalOpen,
  setAccountsModalOpen,
  setToast,
  activeCardProject,
  setControlModalSource,
  setTopbarMode,
  setShowCompanyObservability,
  setActiveHub,
  handleSidebarResizeStart,
  snapshot
}: SidebarContainerProps): React.JSX.Element {
  return (
    <>
      <div
        className={`sidebar-shell flex flex-col relative h-full shrink-0 ${settings.sidebarCollapsed ? 'is-collapsed' : ''}`}
        style={{
          width: settings.sidebarCollapsed ? 0 : settings.sidebarWidth,
          display: settings.sidebarCollapsed ? 'none' : 'flex',
          overflow: 'hidden'
        }}
      >
        {sidebarPanelMode === 'projects' ? (
          <div className="flex flex-col w-full h-full overflow-hidden">
            <div className="flex items-center justify-between px-3 pt-2 pb-1.5 border-b border-[#1f2233]/60 bg-[#101118] shrink-0">
              <span className="text-xs font-semibold text-gray-300 tracking-wide select-none">
                Projects & Workspaces
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="sidebar-rail-btn hover:text-purple-400"
                  onClick={() => setSidebarPanelMode('xomni')}
                  title={`Talk to Project Agent (Xomni)${activeCardProject ? ` · ${activeCardProject.name || activeCardProject.teamName}` : ''}`}
                  aria-label="Talk to Project Agent (Xomni)"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="10" rx="2" />
                    <circle cx="12" cy="5" r="2" />
                    <path d="M12 7v4" />
                    <line x1="8" y1="16" x2="8" y2="16" />
                    <line x1="16" y1="16" x2="16" y2="16" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="sidebar-rail-btn hover:text-white"
                  onClick={() => setSidebarCollapsed(true)}
                  title={`Collapse Sidebar (${modKey()}B)`}
                  aria-label="Collapse Sidebar"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <line x1="9" y1="3" x2="9" y2="21" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="flex-1 w-full min-h-0 overflow-hidden">
              <ProfileSidebar
                dashboardSlot={<DashboardRail />}
                profiles={companyProfiles}
                activeProfileId={activeProfileId}
                activeAppId={activeAppId}
                selectedTeamId={null}
                email={email}
                onEmailChange={setEmail}
                googleBusy={browserAuthBusy || localAuthPhase === 'google'}
                statusLine={statusLine}
                unreadCounts={unreadCounts}
                recentWorkspaces={settings.recentWorkspaces}
                onAddGoogle={() => void handleAddGoogle()}
                onCancelGoogle={handleCancelChrome}
                onToggleSidebar={() => setSidebarCollapsed(true)}
                onSelect={(id: string) => void handleSelectProfile(id)}
                onSelectApp={handleSidebarSelectApp}
                onDelete={(id: string) => {
                  const p = profiles.find((x) => x.id === id)
                  if (!p) return
                  const linked = (snapshot?.projects ?? [])
                    .filter((proj: any) => proj.project.profileId === id)
                    .map((proj: any) => ({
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
                onRename={(id: string, name: string) => {
                  void window.api.profiles.setCustomName(id, name).then(applyProfileUpdate)
                }}
                onToggleMute={(id: string, muted: boolean) => {
                  void window.api.profiles.setMuted(id, muted).then(applyProfileUpdate)
                }}
                onReorder={(ids: string[]) => {
                  void window.api.profiles.reorder(ids).then((list) => {
                    useProfileStore.setState({ profiles: list })
                  })
                }}
                onOpenInSplit={(profileId: string, appId: AppId) => {
                  if (!settings.splitViewEnabled) {
                    setToast('Enable Split view in Settings first.')
                    return
                  }
                  setSplitSecondary({ profileId, appId })
                }}
                onOpenWorkspace={handleOpenWorkspace}
                syncingProfileId={null}
                onSyncWorkspaces={() => undefined}
                onPinFromAvailable={(profileId: string, appId: AppId, teamId: string) => {
                  void pinFromAvailable(profileId, appId, teamId)
                }}
                onUnpin={(profileId: string, appId: AppId, teamId: string) => {
                  void unpinWorkspace(profileId, appId, teamId)
                }}
                onDismissError={() => {}}
                onPlatformSettings={(profileId: string, appId: AppId) => {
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
            </div>
          </div>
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
            setSettings((s) => ({ ...s, sidebarWidth: next }))
            void window.api.app.setSettings({ sidebarWidth: next })
          }}
        />
      </div>

      <aside
        className={`sidebar-rail flex flex-col items-center justify-between py-2 border-r border-[#1a1d2d] bg-[#0c0d14] shrink-0 z-20 ${
          settings.sidebarCollapsed ? 'is-collapsed' : ''
        }`}
        style={{
          width: settings.sidebarCollapsed ? 48 : 0,
          display: settings.sidebarCollapsed ? 'flex' : 'none'
        }}
        aria-label="Collapsed Sidebar Navigation Rail"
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
    </>
  )
}
