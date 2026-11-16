import type { Company } from '../../../shared/company-contract'
import type { DashboardProject } from '../../../shared/dashboard-contract'
import { useDashboardStore } from '../hooks/useDashboard'
import { useProfileStore } from '../hooks/useProfiles'

/**
 * Cards offered by the top-bar "Select Card" dropdown: not completed / removed / hidden, and only
 * the active company's (a card without a company belongs to the FIRST company, as everywhere else).
 * Cards outside the active company used to be listed but could not be selected (the company filter
 * made the active card null, so picking one changed nothing).
 */
export function visibleNavbarProjects(
  projects: DashboardProject[],
  activeCompany: Company | null,
  companies: Company[]
): DashboardProject[] {
  const firstCompanyId = companies[0]?.id
  return projects.filter(
    (p) =>
      p.workflowStatus !== 'completed' &&
      p.workflowStatus !== 'removed' &&
      !p.hiddenInSidebar &&
      (!activeCompany || (p.companyId ? p.companyId === activeCompany.id : activeCompany.id === firstCompanyId))
  )
}

/**
 * Selecting a card in the top bar: show its dashboard tab, clear the active app and park the native
 * embed. (Restored from before the App decomposition: without resetting basicActiveTab and the embed,
 * picking another card while on the Slack tab left the view unchanged.)
 */
export function selectProjectFromNavbar(projectId: string, profileId: string): void {
  const dash = useDashboardStore.getState()
  dash.setCosmicNavigation(profileId, projectId)
  dash.setBasicNavigation(projectId, 'dashboard')
  useProfileStore.getState().clearActiveApp()
  void window.api?.profiles?.setEmbedVisible?.(false)
  void window.api?.profiles?.clearCardSlackEmbed?.()
}

/**
 * Cards for the bookmark bar: the pinned ones, in pin order. Pins live in snapshot.pinnedOrder (the
 * sidebar toggles them there in both the Basic and the Cosmic look); a card without a pin never shows.
 */
export function pinnedProjectsFor(
  projects: DashboardProject[],
  pinnedOrder: string[] | undefined
): DashboardProject[] {
  const byId = new Map(projects.map((p) => [p.id, p]))
  return (pinnedOrder ?? []).map((id) => byId.get(id)).filter((p): p is DashboardProject => Boolean(p))
}
