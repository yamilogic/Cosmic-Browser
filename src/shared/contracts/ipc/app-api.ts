// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { AdminLoginResult, AdminStatus, AppSettings } from '../app'

export interface AppApi {
  getSettings: () => Promise<AppSettings>
  setSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>
  pushRecent: (entry: {
    profileId: string
    appId: string
    teamId: string
    label: string
  }) => Promise<AppSettings>
  lock: () => Promise<void>
  unlock: () => Promise<boolean>
  reportActivity: () => Promise<void>
  checkUpdates: () => Promise<{ ok: boolean; message: string }>
  testNotification: () => Promise<{ ok: boolean; message: string }>
  adminStatus: () => Promise<AdminStatus>
  adminLogin: (
    username: string,
    password: string,
    remember?: boolean
  ) => Promise<AdminLoginResult>
  adminLogout: () => Promise<void>
  onLockStateChanged: (callback: (locked: boolean) => void) => () => void
  onToast: (callback: (message: string) => void) => () => void
  onSettingsChanged: (callback: (settings: AppSettings) => void) => () => void
}
