// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { InsightMood } from './insights'
import type { DashboardSource } from './sources'

export type PersonRole = 'me' | 'client' | 'team' | 'bot'

export interface ScrapedChannelMessage {
  ts: string
  user?: string
  text?: string
  subtype?: string
  permalink?: string
  source?: DashboardSource
  threadTs?: string
  replyCount?: number
  role?: PersonRole
}

export interface DashboardChannelHistoryPayload {
  projectId: string
  channelId?: string
}

export interface DashboardChannelHistoryResult {
  channelId: string
  channelName: string
  messages: ScrapedChannelMessage[]
  cursor?: string
  lastSyncAt?: string
}

/** One day of message activity, split by workspace. Deterministic, main-process. */
export interface DashboardActivityDay {
  /** yyyy-mm-dd (UTC) */
  date: string
  client: number
  ours: number
  isToday: boolean
}

/** Median first-reply time over the last `windowDays`, or null under 3 pairs. */
export interface DashboardResponseStats {
  medianSeconds: number | null
  pairs: number
  windowDays: number
}

export type DashboardAttentionKind =
  | 'question'
  | 'needs-reply'
  | 'blocker'
  | 'risk'
  | 'requirement'
  | 'decision'
  | 'commitment'
  | 'file'
  | 'status'

/** One row for "Needs your attention" / "New since your last visit". */
export interface DashboardAttentionItem {
  kind: DashboardAttentionKind
  text: string
  atIso?: string
  source?: DashboardSource
  channelId?: string
  /** Real Slack message ts only — never an ISO date (an ISO can't match `[data-ts]`). */
  ts?: string
  /** True when source + channelId + ts can address a real Slack message row. */
  canJump?: boolean
  permalink?: string
}

export interface DashboardNewSinceCounts {
  requirements: number
  decisions: number
  commitments: number
  files: number
  statusChanges: number
  questions: number
}

/** Everything the Dashboard page shows that is computed from stored messages. */
export interface DashboardMetrics {
  daily: DashboardActivityDay[]
  messages24h: { client: number; ours: number }
  lastClientContactAt: string | null
  ourResponse: DashboardResponseStats
  waiting: {
    /** needs-reply + open questions, deduped. */
    count: number
    /** Oldest real timestamp among the attention items; null when none is timed. */
    oldestIso: string | null
    /** Reported separately; never added to `count`. */
    blockers: number
    risks: number
    items: DashboardAttentionItem[]
  }
  statusSince: string | null
  /** Empty until at least 3 runs have been recorded. */
  moodTrend: Array<{ atIso: string; mood: InsightMood }>
  newSince: {
    lastViewedAt: string | null
    counts: DashboardNewSinceCounts
    items: DashboardAttentionItem[]
  }
}

export interface DashboardMarkViewedPayload {
  projectId: string
  atIso?: string
}

/* ===== v3 — Schedules ===== */
