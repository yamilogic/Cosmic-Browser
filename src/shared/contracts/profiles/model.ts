// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
export type AppId = 'slack' | 'teams' | 'whatsapp'

export const APP_IDS: readonly AppId[] = ['slack', 'teams', 'whatsapp'] as const

/** Slack browser-session login phases (Google → Slack SSO). */
export type SlackSessionStatus =
  'not-signed-in' | 'signing-in-google' | 'signing-in-slack' | 'signed-in'

/** Teams browser-session login phases (Microsoft identity). */
export type TeamsSessionStatus = 'not-signed-in' | 'signing-in' | 'signed-in'

/** WhatsApp Web login phases (QR link on phone). */
export type WhatsAppSessionStatus = 'not-signed-in' | 'signing-in' | 'signed-in'

export type AppSessionStatus = SlackSessionStatus | TeamsSessionStatus | WhatsAppSessionStatus

/** @deprecated Use SlackSessionStatus / AppSessionStatus — kept for migration helpers. */
export type ProfileSessionStatus = SlackSessionStatus

/** Workspace/org this app session can open (synced / captured). */
export interface AvailableWorkspace {
  teamId: string
  teamName: string
  openUrl: string
  teamDomain?: string
  lastSeenAt: string
  /** Last Slack channel/DM title seen in this workspace (sidebar + recents). */
  lastChannelName?: string
}

/** Pinned subset of availableWorkspaces — quick switcher only. */
export interface PinnedWorkspace {
  teamId: string
  teamName: string
  openUrl: string
  teamDomain?: string
}

/** Candidate scraped from an embed before id is confirmed. */
export interface DiscoveredWorkspace {
  teamId: string | null
  teamName: string
  openUrl: string
  teamDomain?: string
}

export interface AppSession {
  sessionStatus: AppSessionStatus
  availableWorkspaces: AvailableWorkspace[]
  pinnedWorkspaces: PinnedWorkspace[]
}

export interface ProfileApps {
  slack: AppSession
  teams: AppSession
  whatsapp: AppSession
}

export interface CustomLink {
  id: string
  name: string
  url: string
  order: number
  createdAt: string
  partition: string
  hiddenInSidebar?: boolean
}

export const GLOBAL_PROFILE_ID = 'global-account-profile'

export type ProfileScope = 'global' | 'individual' | 'both' | 'observer'

export interface Profile {
  id: string
  /** Root multi-organization company ID this profile belongs to */
  companyId?: string
  displayName: string
  /** Optional friendly label; UI prefers this over displayName (email). */
  customName?: string
  /** Scope of profile: global (main sidebar & shared pool) vs individual (filtered in dashboard projects) vs both */
  accountScope?: ProfileScope
  createdAt: string
  avatarColor: string
  /** Optional photo URL (e.g. captured after Google/Slack sign-in). */
  avatarUrl?: string
  /** Lower sorts first; missing treated as large. */
  sortOrder?: number
  /** When true, skip tray/desktop notifications for this profile. */
  muted?: boolean
  /** When true, hide profile row from left sidebar */
  hiddenInSidebar?: boolean
  /** When true, indicates this is a Global Account aggregator profile */
  isGlobalProfile?: boolean
  /**
   * Google account cookies ready (Chrome password + 2SV).
   * App logins (Slack/Teams) happen separately after the user picks an app.
   */
  googleAuthStatus: 'not-signed-in' | 'signing-in' | 'signed-in'
  apps: ProfileApps
  customLinks?: CustomLink[]
}

export function profileDisplayLabel(profile: Profile): string {
  const custom = profile.customName?.trim()
  return custom || profile.displayName
}
