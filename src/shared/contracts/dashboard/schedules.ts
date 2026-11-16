// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { DashboardSourceScheduleState } from './scrape-runs'
import type { DashboardSource } from './sources'

export type DashboardScheduleKind = 'slack-sync' | 'agent-analysis' | 'daily-recheck'

/** The only intervals the selector offers; sub-minute fast intervals (3s, 5s, 10s, 15s, 20s, 30s) down to 0.05m. */
export const DASHBOARD_SCHEDULE_INTERVALS = [0.05, 0.083, 0.167, 0.25, 0.333, 0.5, 1, 5, 10, 15, 30, 60] as const

export type DashboardScheduleInterval = (typeof DASHBOARD_SCHEDULE_INTERVALS)[number]

export interface DashboardScheduleSettings {
  slackSync: { enabled: boolean; intervalMinutes: DashboardScheduleInterval }
  /** Default off; a once-a-day re-ground while Orbit is open. */
  dailyRecheck: { enabled: boolean; hour: number }
}

export interface DashboardScheduleRunSource {
  source: DashboardSource
  ok: boolean
  error?: string | null
}

export interface DashboardScheduleRun {
  id: string
  kind: DashboardScheduleKind
  startedAt: string
  finishedAt: string
  status: 'ok' | 'error' | 'skipped'
  /** One honest line for the history row. */
  detail: string
  projects?: number
  newMessages?: number
  sources?: DashboardScheduleRunSource[]
}

export interface DashboardSchedulesState {
  settings: DashboardScheduleSettings
  lastRunAt: Record<DashboardScheduleKind, string | null>
  /** Next Slack sync; null while paused. */
  nextRunAt: string | null
  /** Next daily re-check; null while off. */
  nextDailyRunAt: string | null
  running: boolean
  runs: DashboardScheduleRun[]
  /** Per-source schedules derived from each card's `sources[]`. */
  sources?: DashboardSourceScheduleState[]
}

export interface DashboardUpdateSchedulePayload {
  slackSync?: { enabled?: boolean; intervalMinutes?: number }
  dailyRecheck?: { enabled?: boolean; hour?: number }
}

export interface DashboardRunSchedulePayload {
  kind: 'slack-sync' | 'daily-recheck'
}
