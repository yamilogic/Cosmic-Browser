// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { InsightStatus, ProjectInsight } from './insights'
import type { DashboardMetrics } from './metrics'
import type { DashboardProject } from './project'
import type { DashboardMood, DashboardSource, DashboardSyncState } from './sources'

export interface DashboardChannelDelta {
  channelId: string
  channelName: string
  /** Which workspace this channel belongs to (absent on rows stored before v3). */
  source?: DashboardSource
  messageCount: number
  /** New messages added by the latest sync (tiny +N chip on the card). */
  newMessageCount?: number
  /** ISO of newest stored message. */
  latestMessageAt: string
  /** Slack ts cursor of newest stored message. */
  cursor: string
  lastSyncAt: string
}

export interface DashboardProjectSnapshot {
  project: DashboardProject
  /** 1-line summary of latest activity (latest messages distilled locally). */
  summary: string
  newMessageCount: number
  totalMessageCount: number
  /** 0–100 completion: manual if set, else activity estimate. */
  completion: number
  /** Derived pace hint: 'ahead' | 'on-track' | 'stale'. */
  pace: 'ahead' | 'on-track' | 'stale'
  mood: { state: DashboardMood; signal: string }
  /** Dates found in messages (heuristic) — manual project dates win. */
  extractedDates: { startDate?: string; endDate?: string }
  effectiveDates: { startDate?: string; endDate?: string }
  perChannel: DashboardChannelDelta[]
  /** ISO of the last successful sync covering this project. */
  lastUpdatedAt: string | null
  syncState: DashboardSyncState
  /** Set when our team workspace failed while the client workspace synced fine. */
  ourWorkspaceError?: string | null
  /** Deterministic Dashboard-page metrics (absent until the first snapshot build). */
  metrics?: DashboardMetrics
  /** v2.2 NVIDIA NIM rolling insight (undefined/null = not generated yet). */
  insight?: ProjectInsight | null
  insightUpdatedAt?: string | null
  insightModel?: string | null
  /** 'ai' = NVIDIA NIM, 'heuristic' = local fallback. */
  insightSource?: 'ai' | 'heuristic' | null
  newSinceLastInsight?: number
}

export interface DashboardManualToken {
  /** Vault key, e.g. "DASH_TOKEN_ACME". */
  key: string
  /** Workspace info if token already validated. */
  teamName?: string
  teamId?: string
  scopes?: string[]
  validated: boolean
  valid?: boolean
}

export interface DashboardSnapshot {
  projects: DashboardProjectSnapshot[]
  manualTokens: DashboardManualToken[]
  syncIntervalSeconds: number
  /** v2.3 — one line across all workspaces (each item names its workspace). */
  digest?: DashboardDigest | null
  /** Client-projects page: user-owned order for the Pinned section. */
  pinnedOrder?: string[]
}

export interface DashboardPinnedOrderPayload {
  order: string[]
}

/** v2.3 — cross-workspace digest (the ONLY place workspaces are combined). */
export interface DashboardDigest {
  /** ≤20 words — the single most urgent thing across all workspaces. */
  topPriority: string
  /** workspaces whose client is waiting on a reply */
  needsReply: string[]
  /** workspaces that are at risk / blocked */
  atRisk: string[]
  atIso: string
  source: 'ai' | 'local'
  /** sha256 of the digest inputs; lets refresh skip the provider when unchanged. */
  inputHash?: string
}

/** v2.3 — one item per workspace for the "Recent" strip. */
export type RecentActivityKind =
  'client-question' | 'client-message' | 'decision' | 'delivery' | 'blocker' | 'chatter'

export interface RecentActivity {
  projectId: string
  projectName: string
  /** Workspace name — ALWAYS shown so workspaces are never mixed up. */
  teamName: string
  channelName: string
  who: string
  text: string
  /** ISO timestamp of the underlying message */
  ts: string
  kind: RecentActivityKind
  needsReply: boolean
  status: InsightStatus
  /** importance score (higher = more important) */
  score: number
  /** one meaningful sentence (never raw chat noise) */
  oneLine: string
  /** "old → new" when the status changed */
  delta?: string
  /** hours since last message (for inactive filter) */
  hoursSinceLastMessage: number
  /** meaningful messages that arrived after the owner last viewed this card */
  newMessages?: number
}
