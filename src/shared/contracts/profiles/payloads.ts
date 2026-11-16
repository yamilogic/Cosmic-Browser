// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { AppId, AppSessionStatus } from './model'

export interface ProfileSessionStatusPayload {
  profileId: string
  appId: AppId
  sessionStatus: AppSessionStatus
}

export interface SlackWorkspaceLink {
  profileId: string
  teamId: string
  teamName: string
  teamDomain: string
  connectedAt: string
  scopes: string[]
}

export interface SlackChannelSummary {
  id: string
  name: string
  isPrivate: boolean
  topic?: string
  created?: number
  memberCount?: number
}

export interface SlackMessageSummary {
  ts: string
  user?: string
  text: string
}

export interface CreateProfileInput {
  displayName: string
  companyId?: string
}

export interface ProfileIdPayload {
  profileId: string
  deleteCards?: boolean
}

export interface AppScopedPayload {
  profileId: string
  appId: AppId
}

export interface WorkspacePayload {
  profileId: string
  teamId: string
}

export interface PinFromAvailablePayload {
  profileId: string
  appId: AppId
  teamId: string
}

export interface UnpinWorkspacePayload {
  profileId: string
  appId: AppId
  teamId: string
}

export interface SyncWorkspacesPayload {
  profileId: string
  appId: AppId
  bounds: ViewportBounds
}

export interface OpenWorkspacePayload {
  profileId: string
  appId: AppId
  teamId: string
  bounds: ViewportBounds
}

export interface StartAppLoginPayload {
  profileId: string
  appId: AppId
  /** Required for embed-first login so the right-pane view can be shown. */
  bounds?: ViewportBounds
}

export interface StartGoogleAuthPayload {
  profileId: string
  /** Right-pane bounds so Google sign-in loads in the main embed. */
  bounds?: ViewportBounds
}

export interface ActivateAppPayload {
  profileId: string
  appId: AppId
  bounds: ViewportBounds
}

export interface ChannelHistoryPayload {
  profileId: string
  teamId: string
  channelId: string
  limit?: number
}

export interface ViewportBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface ActivateProfilePayload {
  profileId: string
  bounds: ViewportBounds
}

export interface CurrentWorkspaceInfo {
  profileId: string
  appId: AppId
  teamId: string
  url: string
}

export interface WorkspaceThemePayload {
  profileId: string
  appId: AppId | 'default'
  teamId?: string
  /** Primary accent (buttons, highlights) */
  accent: string
  /** Sidebar surface tint */
  sidebar: string
  /** Detected Slack (or app) chrome luminance */
  mode?: 'light' | 'dark'
}

/** Workspace → cards mapping (persisted in workspace-mappings.json). */
export interface WorkspaceMapping {
  workspaceId: string
  projectIds: string[]
  updatedAt: string
}
