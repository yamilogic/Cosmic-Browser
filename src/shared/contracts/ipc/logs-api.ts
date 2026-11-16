// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { LogCategory, LogEntry, LogFilter, LogLevel } from '../logs'

export interface LogsApi {
  getRecent: (filter?: LogFilter) => Promise<LogEntry[]>
  getProjectLogs: (projectId: string, filter?: LogFilter) => Promise<LogEntry[]>
  clearProjectLogs: (projectId: string) => Promise<void>
  setRetention: (minutes: number) => Promise<void>
  clear: () => Promise<void>
  export: () => Promise<{ ok: boolean; count: number; content: string }>
  logAction: (
    category: LogCategory,
    level: LogLevel,
    message: string,
    meta?: unknown
  ) => Promise<void>
  onLogEntry: (callback: (entry: LogEntry) => void) => () => void
}
