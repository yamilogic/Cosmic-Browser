// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
export interface AppSettings {
  notificationsEnabled: boolean
  idleLockMinutes: number
  theme: 'system' | 'light' | 'dark'
  sidebarDensity: 'comfortable' | 'compact'
  /** Sidebar pixel width (user-resizable). */
  sidebarWidth: number
  /** When true, primary sidebar is collapsed (IDE-style). */
  sidebarCollapsed: boolean
  idleSleepMinutes: number
  splitViewEnabled: boolean
  notificationSound: boolean
  recentWorkspaces: Array<{
    profileId: string
    appId: string
    teamId: string
    label: string
    at: string
  }>
  sidebarLook: 'minimal' | 'ancient' | 'new-cosmic' | 'basic'
  showLookSwitcher: boolean
  showRecentSection: boolean
  showTopbarAddWebsite?: boolean
  sidebarButtons: {
    addWebsite: boolean
    newProject: boolean
    newProfile: boolean
    observer: boolean
    profilesHub: boolean
  }
  showScrapeProgressLine?: boolean
  /** Global gate for scraping personal DMs. Cards may override. Default: false. */
  scrapePersonalDms?: boolean
  showGoogleEmailInputInSidebar?: boolean
  showProfileScopeSelector?: boolean
  /** When true, show "OBSERVER VIEW" label + divider above the 6 bottom sidebar buttons. Default: false. */
  showObserverViewHeader?: boolean
  /** When true, display Project Cards (Freelancer Cards) section in the profile avatar popover menu. Default: true. */
  showProjectCardsInProfileMenu?: boolean
  /** Base layout presets for sidebar apps: none (empty), standard (Slack, Teams, WhatsApp), extended, full */
  baseAppLayout?: 'none' | 'standard' | 'extended' | 'full'
  /** When true, display quick actions (hide/remove) on sidebar items hover. Default: true. */
  showSidebarItemActions?: boolean
  /** When true, display the hide (👁) button on profile headers in the main sidebar. Default: false. */
  showSidebarProfileHideButton?: boolean
  /** When true, display Profile navigation button in sidebar (All Profiles / Profile). Default: true. */
  showSidebarProfileNavButton?: boolean
  /** When true, display Dashboard navigation button in sidebar (Full Dashboard / Dashboard). Default: true. */
  showSidebarDashboardNavButton?: boolean
  /** Backward compatibility: display Profile and Dashboard navigation buttons in sidebar. Default: true. */
  showCosmicProfileNavButtons?: boolean
  /** When true, display "Linked Accounts & Workspaces" section in the Create Project Card modal. Default: false. */
  showNewProjectLinkedAccounts?: boolean
  /** When true, display Agent Control & Slack Dispatcher card on dashboard. Default: false. */
  showDashboardAgentControl?: boolean
  /** When true, include Slack messages & activity in Dashboard feed. Default: true. */
  showDashboardSlack?: boolean
  /** When true, include Microsoft Teams messages & activity in Dashboard feed. Default: true. */
  showDashboardTeams?: boolean
  /** When true, include WhatsApp messages & activity in Dashboard feed. Default: true. */
  showDashboardWhatsApp?: boolean
  /** When true, display Latest Messages & Activity feed card on dashboard. Default: true. */
  showDashboardActivityFeed?: boolean
  /** When true, display Needs Your Attention section on dashboard. Default: true. */
  showDashboardAttention?: boolean
  /** When true, display Decision Vault card on dashboard. Default: true. */
  showDashboardDecisionVault?: boolean
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  showDashboardAgentControl: false,
  showDashboardSlack: true,
  showDashboardTeams: true,
  showDashboardWhatsApp: true,
  showDashboardActivityFeed: true,
  showDashboardAttention: true,
  showDashboardDecisionVault: true,
  showNewProjectLinkedAccounts: false,
  baseAppLayout: 'standard',
  showSidebarItemActions: true,
  showSidebarProfileHideButton: false,
  showSidebarProfileNavButton: true,
  showSidebarDashboardNavButton: true,
  showCosmicProfileNavButtons: true,
  notificationsEnabled: true,
  idleLockMinutes: 15,
  theme: 'dark',
  sidebarDensity: 'comfortable',
  sidebarWidth: 300,
  sidebarCollapsed: false,
  idleSleepMinutes: 30,
  splitViewEnabled: false,
  notificationSound: false,
  recentWorkspaces: [],
  sidebarLook: 'basic',
  showLookSwitcher: false,
  showRecentSection: true,
  showTopbarAddWebsite: false,
  showScrapeProgressLine: true,
  scrapePersonalDms: false,
  showGoogleEmailInputInSidebar: true,
  showProfileScopeSelector: false,
  showObserverViewHeader: false,
  showProjectCardsInProfileMenu: true,
  sidebarButtons: {
    addWebsite: false,
    newProject: false,
    newProfile: false,
    observer: false,
    profilesHub: false
  }
}
