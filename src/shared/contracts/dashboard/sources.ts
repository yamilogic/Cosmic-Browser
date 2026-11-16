// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { DashboardScheduleInterval } from './schedules'
import type { ScrapeRunStatus } from './scrape-runs'

export type DashboardAppId = 'slack'

export type DashboardTokenSource = 'oauth' | 'manual'

export type DashboardMood = 'good' | 'neutral' | 'tense'

export type DashboardSyncState = 'idle' | 'syncing' | 'error'

/** Where a stored message came from: the card's client workspace, or our own. */
export type DashboardSource = 'client' | 'ours' | `browser:${string}`

export type DashboardTeamWorkspaceSource = 'oauth' | 'manual' | 'none'

/** One workspace the app can already reach, offered when connecting ours. */
export interface DashboardTeamWorkspaceCandidate {
  profileId: string
  profileName: string
  teamId: string
  teamName: string
  teamDomain: string
  scopes: string[]
}

/** Public view of the one team workspace shared by every card. Never a token. */
export interface DashboardTeamWorkspace {
  connected: boolean
  profileId: string | null
  teamId: string | null
  teamName: string | null
  teamDomain: string | null
  source: DashboardTeamWorkspaceSource
  /** Mask such as "••••abcd"; null when nothing is connected. */
  maskedToken: string | null
  /** Last known health of the connected token. */
  status: 'connected' | 'needs-reconnect'
  lastVerifiedAt: string | null
  /**
   * Legacy global pins. Kept for existing cards until per-project Our Slack
   * channel mapping lands; new cards map channels on the project.
   */
  channels: DashboardMonitor[]
  updatedAt: string | null
}

export interface DashboardTeamWorkspaceConnectPayload {
  source: 'oauth' | 'manual'
  profileId?: string
  teamId?: string
  /** Raw token, only for source = 'manual'. Never returned by main. */
  token?: string
}

export interface DashboardTeamWorkspaceChannelsPayload {
  channels: DashboardMonitor[]
}

export interface DashboardMonitor {
  /** Monitored Slack channel (public channel, private group, or mpim). */
  channelId: string
  channelName: string
}

export type ProjectSourceChannelKind = 'public' | 'private' | 'dm' | 'group-dm'

/** Effective at scrape time: card override wins, otherwise the global setting. */
export type ProjectSourceDmPolicy = 'inherit' | 'on' | 'off'

/** Include = read only ticked channels. Exclude = read everything except ticked. */
export type ProjectSourceSelectionMode = 'include' | 'exclude'

export type AutoReplyPolicy =
  | 'disabled'
  | 'all'
  | 'needs_reply'
  | 'task_only'
  | 'mention_dm'
  | 'draft_only'

export type AutoReplyPersona =
  | 'professional'
  | 'friendly'
  | 'concise'
  | 'empathetic'
  | 'technical'
  | 'executive'

export interface ProjectSourceChannel {
  id: string
  name: string
  isPrivate?: boolean
  isDm?: boolean
  /** Explicit kind; kept optional so older stored sources stay valid. */
  kind?: ProjectSourceChannelKind
  enabled?: boolean
  /** Context read for AI agents (defaults to false) */
  agentRead?: boolean
  /** Write permission for AI agents / schedules to post messages (defaults to false) */
  agentWrite?: boolean
  /** Real-time autonomous auto-reply authorization (defaults to false) */
  autoReply?: boolean
  /** Configurable auto-reply policy for this channel/contact. Defaults to 'disabled'. */
  autoReplyPolicy?: AutoReplyPolicy
  /** Configurable AI response persona/tone for this channel/contact. Defaults to 'professional'. */
  autoReplyPersona?: AutoReplyPersona
  created?: number
  memberCount?: number
  topic?: string
}

export type ProjectSourceStatus =
  'connected' | 'needs-login' | 'challenge' | 'adapter-broken' | 'paused' | 'running'

export interface ProjectSource {
  id: string
  kind: 'token' | 'browser'
  platform: 'slack' | 'teams' | 'whatsapp' | 'upwork' | 'discord' | 'googlechat' | 'custom' | string
  profileId?: string
  workspaceId: string
  workspaceName: string
  /** Optional direct URL for web-only card sources (non-Slack platforms). */
  url?: string
  channels: ProjectSourceChannel[]
  role: 'client' | 'ours'
  enabled: boolean
  backfillDays: 1 | 7 | 30
  /** Configurable historical depth in days (defaults to 30 for 1-month lookback). */
  historyWindowDays?: number
  /** Include selected channels only, or exclude the ticked ones. */
  selectionMode?: ProjectSourceSelectionMode
  /** Set once the user has reviewed the channel picker; legacy sources are unset. */
  channelsReviewedAt?: string
  /** Hard limit for sleep/wake catch-up. Defaults to the global 7 days. */
  catchUpCapDays?: number
  status?: ProjectSourceStatus
  lastReadAt?: string
  lastReadNewCount?: number
  /** Per-source auto-scrape. Absent = legacy behaviour (enabled, 5 min). */
  scheduleEnabled?: boolean
  scheduleIntervalMinutes?: DashboardScheduleInterval
  /** Hours of history a run tries to cover. Default 6. */
  backfillHours?: number
  /** DM scraping override; effective policy = this, else global AppSettings. */
  allowDms?: ProjectSourceDmPolicy
  /** Engine used for ingestion & dispatch: direct_api (~150ms zero-DOM) or browser_dom. Defaults to direct_api. */
  engine?: 'direct_api' | 'browser_dom'
  /** Persisted sender allow-list (display names). Empty = everyone. */
  selectedPeople?: string[]
  /** Ingestion engine mode: 'direct_api' for fast token-based API polling, 'browser' for headless DOM scraping. Default 'direct_api'. */
  engineMode?: 'direct_api' | 'browser'
  lastScrapeAt?: string
  lastScrapeStatus?: ScrapeRunStatus
  lastScrapeError?: string
  lastScrapeRunId?: string
  createdAt: string
  updatedAt: string
}

export type ProjectWorkflowStatus = 'active' | 'stopped' | 'removed' | 'completed'
