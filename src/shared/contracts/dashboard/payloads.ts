// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { DashboardProject } from './project'
import type { DashboardManualToken, DashboardSnapshot } from './snapshot'
import type { DashboardSource, ProjectSource, ProjectSourceChannel } from './sources'
import type { AppId } from '../profiles'

export type DashboardSyncProgressPayload = {
  projectIds: Array<string>
  syncing: boolean
  current: number
  total: number
  projectId: string | null
  phase: 'idle' | 'syncing' | 'complete' | 'error'
  message?: string
}

export interface DashboardListChannelsPayload {
  tokenSource?: 'oauth' | 'manual'
  profileId?: string
  teamId?: string
  manualTokenKey?: string
  /** 'ours' lists the globally connected team workspace instead of a card's. */
  source?: DashboardSource
}

/** Discover channels with the card's existing browser session (no token). */
export interface DashboardDiscoverSourceChannelsPayload {
  /** Optional while the wizard is still creating the card. */
  projectId?: string
  /** Optional for a new source; omit to discover before the source exists. */
  sourceId?: string
  /** Target communication platform. When omitted, derived from sourceId or source. */
  platform?: 'slack' | 'teams' | 'whatsapp'
  /** Optional fallbacks when the source row is being created. */
  profileId?: string
  workspaceId?: string
}

export interface DashboardDiscoverSourceChannelsResult {
  channels: ProjectSourceChannel[]
  error?: string
}

/** Atomic source patch — never replaces the whole project. */
export interface DashboardUpdateSourcePayload {
  projectId: string
  sourceId: string
  patch: Partial<Omit<ProjectSource, 'id' | 'createdAt' | 'updatedAt'>>
}

export interface DashboardUpdateSourceResult {
  source: ProjectSource
  snapshot: DashboardSnapshot
}

export interface SyncNowPayload {
  projectId?: string
}

export interface ProjectUpsertPayload {
  project:
    | Omit<DashboardProject, 'id' | 'createdAt'>
    | (Omit<DashboardProject, 'createdAt'> & { id: string })
}

export interface ProjectDeletePayload {
  projectId: string
}

export interface ManualTokenPayload {
  key: string
  token: string
}

export interface DashboardViewSetPayload {
  /** When true renderer shows dashboard view (native embed hidden). */
  open: boolean
  appId?: AppId | null
}

export interface ValidateTokenResultPayload extends DashboardManualToken {
  valid: boolean
  error?: string
  /** Slack user (display login) from auth.test — used to prefill client name. */
  userName?: string
  /** Slack user id of the token owner — used to tell "me" from "the client". */
  userId?: string
}

/** Public app identity so the wizard can render the exact manifest JSON for the user. */
export interface DashboardAppClientConfig {
  clientId: string
  redirectUri: string
}

/* ===== v2.2 — NVIDIA NIM insight engine ===== */
