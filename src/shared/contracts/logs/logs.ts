// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'security'

export type LogCategory =
  | 'ui'
  | 'nav'
  | 'ipc'
  | 'sync'
  | 'auth'
  | 'sec'
  | 'system'
  | 'error'
  | 'schedule'
  | 'scrape'
  | 'ai'
  | 'permission'
  | 'dispatch'
  | 'throttle'
  | 'a2a'

export interface LogEntry {
  id: string
  level: LogLevel
  category: LogCategory
  message: string
  meta?: unknown
  ts: string
  projectId?: string
  cardName?: string
}

export interface LogFilter {
  level?: LogLevel | 'all'
  category?: LogCategory | 'all'
  query?: string
  projectId?: string
}
