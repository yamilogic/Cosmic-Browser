// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { CompanyApi } from './company-api'
import type { NetworkApi } from './network-api'
import type { ProfilesApi } from './profiles-api'
import type { AppApi } from './app-api'
import type { SlackApi } from './slack-api'
import type { DashboardApi } from './dashboard-api'
import type { LogsApi } from './logs-api'
import type { StorageApi } from './storage-api'
import type { WindowControlsApi } from './window-controls-api'

export interface IpcApi {
  company: CompanyApi
  network: NetworkApi
  profiles: ProfilesApi
  app: AppApi
  slack: SlackApi
  dashboard: DashboardApi
  logs: LogsApi
  storage: StorageApi
  windowControls?: WindowControlsApi
}
