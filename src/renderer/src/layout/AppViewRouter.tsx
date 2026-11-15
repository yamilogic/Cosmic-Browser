import React from 'react'
import type { Company } from '../../../shared/company-contract'
import type { DashboardProject, ProfileHub } from '../../../shared/dashboard-contract'
import type { Profile } from '../../../shared/types'
import { AuthChromePane, type AuthChromePhase } from '../components/AuthChromePane'
import { CompanyObservabilityView } from '../components/observability/CompanyObservabilityView'
import { ProfileHubView } from '../components/hubs/ProfileHubView'
import { StartPage } from '../components/browser/StartPage'
import { SlackViewport } from '../components/SlackViewport'
import ObserverView from '../components/dashboard/ObserverView'
import { CosmicWorkspaceView } from '../components/dashboard/CosmicWorkspaceView'
import DashboardView from '../components/dashboard/DashboardView'
import { useDashboardStore } from '../hooks/useDashboard'

export interface AppViewRouterProps {
  splitOn: boolean
  browserAuthBusy: boolean
  authPhase: AuthChromePhase | null
  handleAuthDockBounds: () => void
  handleCancelChrome: () => void
  whatsappSigningIn: boolean
  showCompanyObservability: boolean
  activeCompany: Company | null
  companyProfiles: Profile[]
  projectsList: DashboardProject[]
  setShowCompanyObservability: (show: boolean) => void
  setTopbarMode: (mode: 'card' | 'browser') => void
  activeHub: ProfileHub | null
  activeProfile?: Profile | null
  setActiveHub: (hub: ProfileHub | null) => void
  topbarMode: 'card' | 'browser'
  isNewTab: boolean
  handleOmniboxNavigate: (url: string) => void
  setCreateCardModalOpen: (open: boolean) => void
  handleBoundsChange: () => void
  showObserverView: boolean
  setShowObserverView: (show: boolean) => void
  showCosmicCard: boolean
  sidebarLook?: 'minimal' | 'ancient' | 'new-cosmic' | 'basic'
  showDashboard: boolean
  showEmbed: boolean
  basicActiveTab: string
}

export const AppViewRouter: React.FC<AppViewRouterProps> = ({
  splitOn,
  browserAuthBusy,
  authPhase,
  handleAuthDockBounds,
  handleCancelChrome,
  whatsappSigningIn,
  showCompanyObservability,
  activeCompany,
  companyProfiles,
  projectsList,
  setShowCompanyObservability,
  setTopbarMode,
  activeHub,
  activeProfile,
  setActiveHub,
  topbarMode,
  isNewTab,
  handleOmniboxNavigate,
  setCreateCardModalOpen,
  handleBoundsChange,
  showObserverView,
  setShowObserverView,
  showCosmicCard,
  sidebarLook,
  showDashboard,
  showEmbed,
  basicActiveTab
}) => {
  return (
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
          profile={activeProfile || null}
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
        <CosmicWorkspaceView sidebarLook={sidebarLook} />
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
  )
}
