import type { DashboardProject } from '../../../../../shared/dashboard-contract'

export type SettingsTabKey =
  | 'general'
  | 'ai'
  | 'documents'
  | 'sources'
  | 'channels'
  | 'schedule'
  | 'dashboard'
  | 'sidebar'
  | 'danger'

export interface BaseTabProps {
  project: DashboardProject
}
