// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { DashboardScheduleInterval } from './schedules'
import type { ProjectSourceDmPolicy, ProjectSourceSelectionMode } from './sources'

export type ScrapeTrigger = 'scheduled' | 'manual' | 'startup'

export type ScrapeRunStatus = 'success' | 'partial' | 'error' | 'stopped'

export type ScrapeChannelKind = 'public' | 'private' | 'dm' | 'group-dm'

export interface ScrapeRunWindow {
  /** Slack ts (or ISO for token sources) the window starts at. */
  startTs: string
  /** Slack ts (or ISO) the window ends at. */
  endTs: string
  backfillHours: number
  /** Seconds of history the reader could not reach (scroll/DOM cap). */
  gapSeconds?: number
}

export interface ScrapeRunChannel {
  channelId: string
  channelName: string
  kind: ScrapeChannelKind
  messagesRead: number
  newMessages: number
  status: 'read' | 'empty' | 'skipped' | 'error'
  skippedReason?: string
  error?: string
  engineMode?: 'direct_api' | 'browser'
}

export interface ScrapeRunPerson {
  name: string
  messages: number
}

export interface ScrapeRunFilters {
  includeKinds: ScrapeChannelKind[]
  channelIds?: string[]
  people?: string[]
}

export interface ScrapeRunMessageSnippet {
  channelId: string
  channelName?: string
  sender: string
  ts: string
  snippet: string
}

/** One persisted audit row for a scrape (scheduled or manual). */
export interface ScrapeRunLog {
  runId: string
  ts: string
  startedAt: string
  trigger: ScrapeTrigger
  projectId: string
  projectName: string
  sourceId: string
  sourceKind: 'token' | 'browser'
  /** Originating platform: Slack, Microsoft Teams, or WhatsApp Web. */
  platform?: 'slack' | 'teams' | 'whatsapp'
  /** Ingestion engine used for this scrape run: direct Slack API or browser DOM scraper. */
  engineMode?: 'direct_api' | 'browser'
  workspaceId: string
  workspaceName: string
  channelsRead: number
  messagesRead?: number
  newMessages: number
  snippets?: ScrapeRunMessageSnippet[]
  window: ScrapeRunWindow
  channels: ScrapeRunChannel[]
  people: ScrapeRunPerson[]
  filters: ScrapeRunFilters
  durationMs: number
  llmCalls: number
  status: ScrapeRunStatus
  error?: string
  errorCode?: string
}

export interface ScrapeRunQuery {
  projectId?: string
  sourceId?: string
  platform?: 'slack' | 'teams' | 'whatsapp' | 'all'
  limit?: number
  status?: ScrapeRunStatus | 'all'
  trigger?: ScrapeTrigger | 'all'
  engineMode?: 'direct_api' | 'browser' | 'all'
}

/** Per-run overrides. Never persisted unless the user saves them. */
export interface DashboardScrapeOptions {
  channelIds?: string[]
  people?: string[]
  includePublic?: boolean
  includePrivate?: boolean
  includeDms?: boolean
  /** Per-run override of the persisted source scope. */
  selectionMode?: ProjectSourceSelectionMode
  /** When true, forces a full 30-day (1-month) lookback window from now. */
  force30Days?: boolean
  /** When true, ignores existing cursor and re-scrapes entire channel history back to genesis inception (sinceTs = 0). */
  forceGenesis?: boolean
  /** Time lookback window in days (e.g., 30, 90, 230). 0 indicates genesis inception. */
  days?: number
}

export interface DashboardScrapePayload {
  projectId: string
  sourceId?: string
  trigger?: ScrapeTrigger
  options?: DashboardScrapeOptions
}

export interface DashboardCancelScrapePayload {
  projectId?: string
  runId?: string
}

export interface DashboardSourceSchedulePayload {
  projectId: string
  sourceId: string
  scheduleEnabled?: boolean
  scheduleIntervalMinutes?: DashboardScheduleInterval
  backfillHours?: number
  allowDms?: ProjectSourceDmPolicy
  selectedPeople?: string[]
}

export interface DashboardSourceScheduleState {
  projectId: string
  projectName: string
  sourceId: string
  workspaceName: string
  enabled: boolean
  scheduleEnabled: boolean
  intervalMinutes: DashboardScheduleInterval
  lastRunAt: string | null
  lastStatus?: ScrapeRunStatus
  nextRunAt: string | null
  running: boolean
}
