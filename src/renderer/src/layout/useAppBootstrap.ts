import { useEffect } from 'react'
import type { AppSettings } from '../../../shared/ipc-contract'
import type { AppId, Profile } from '../../../shared/types'
import { APP_IDS } from '../../../shared/types'
import type { Company } from '../../../shared/company-contract'
import { useDashboardStore } from '../hooks/useDashboard'
import {
  applyDocumentTheme,
  applySidebarDensity,
  applySidebarWidth,
  applyWorkspaceTheme
} from '../lib/workspace-theme'
import { viewportBounds } from './AppGeometry'

export function useAppBootstrap({
  adminAuthenticated,
  setAdminConfigured,
  setAdminAuthenticated,
  setAdminEnvPathHint,
  setAdminReady,
  setCompanies,
  setActiveCompany,
  setApiDrawerState,
  settings,
  setSettings,
  applySessionStatus,
  applyProfileUpdate,
  activateProfile,
  selectApp,
  setStatusLine,
  lastAppByProfile,
  setUnreadCounts,
  setLocked,
  showToast,
  openWorkspace,
  loadProfiles,
  clearStuckAuth,
  refreshSettings
}: {
  adminAuthenticated: boolean
  setAdminConfigured: (c: boolean) => void
  setAdminAuthenticated: (a: boolean) => void
  setAdminEnvPathHint: (h: string) => void
  setAdminReady: (r: boolean) => void
  setCompanies: (list: Company[]) => void
  setActiveCompany: (c: Company | null) => void
  setApiDrawerState: React.Dispatch<React.SetStateAction<{ isOpen: boolean; tab: 'apis' | 'logs' | 'auth'; partitionKey?: string }>>
  settings: AppSettings
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>
  applySessionStatus: (profileId: string, appId: AppId, status: any) => void
  applyProfileUpdate: (profile: Profile) => void
  activateProfile: (id: string, bounds?: any) => Promise<void>
  selectApp: (profileId: string, appId: AppId, bounds?: any) => Promise<void>
  setStatusLine: (line: string) => void
  lastAppByProfile: React.MutableRefObject<Record<string, AppId>>
  setUnreadCounts: (counts: Record<string, number>) => void
  setLocked: (locked: boolean) => void
  showToast: (msg: string | null) => void
  openWorkspace: (profileId: string, appId: AppId, teamId: string, bounds?: any) => Promise<void>
  loadProfiles: () => Promise<void>
  clearStuckAuth: () => Promise<void>
  refreshSettings: () => Promise<void>
}) {
  useEffect(() => {
    void window.api.app
      .adminStatus()
      .then((status) => {
        setAdminConfigured(status.configured)
        setAdminAuthenticated(status.authenticated)
        if (status.envPathHint) setAdminEnvPathHint(status.envPathHint)
        setAdminReady(true)
      })
      .catch((err) => {
        console.error('Failed to get admin status', err)
        setAdminReady(true)
      })
  }, [setAdminConfigured, setAdminAuthenticated, setAdminEnvPathHint, setAdminReady])

  useEffect(() => {
    if (!adminAuthenticated) return
    void (async () => {
      await clearStuckAuth()
      await loadProfiles()
      await refreshSettings()
    })()
  }, [adminAuthenticated, loadProfiles, clearStuckAuth, refreshSettings])

  useEffect(() => {
    void window.api?.company?.list?.().then((list) => {
      if (list && list.length > 0) {
        setCompanies(list)
        setActiveCompany(list[0])
      }
    }).catch(() => {})
  }, [setCompanies, setActiveCompany])

  useEffect(() => {
    return window.api?.network?.onOpenDrawer?.(({ partitionKey, tab }) => {
      setApiDrawerState({ isOpen: true, tab, partitionKey })
    })
  }, [setApiDrawerState])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = (): void => {
      if (settings.theme === 'system') applyDocumentTheme('system')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [settings.theme])

  useEffect(() => {
    return window.api.profiles.onSessionStatusChanged(({ profileId, appId, sessionStatus }) => {
      applySessionStatus(profileId, appId, sessionStatus)
    })
  }, [applySessionStatus])

  useEffect(() => {
    return window.api.profiles.onProfileUpdated((profile) => {
      applyProfileUpdate(profile)
    })
  }, [applyProfileUpdate])

  useEffect(() => {
    return window.api.profiles.onWorkspaceThemeChanged((payload) => {
      applyWorkspaceTheme(payload)
    })
  }, [])

  useEffect(() => {
    return window.api.profiles.onAuthProgress((message) => {
      if (message.startsWith('open-profile:')) {
        const id = message.slice('open-profile:'.length)
        void activateProfile(id, viewportBounds())
        return
      }
      if (message.startsWith('open-app:')) {
        const parts = message.split(':')
        const profileId = parts[1]
        const appId = parts[2] as AppId
        if (profileId && APP_IDS.includes(appId)) {
          lastAppByProfile.current[profileId] = appId
          void selectApp(profileId, appId, viewportBounds())
        }
        return
      }
      setStatusLine(message)
    })
  }, [activateProfile, selectApp, lastAppByProfile, setStatusLine])

  useEffect(() => {
    return window.api.profiles.onUnreadCountsChanged((counts) => {
      setUnreadCounts(counts)
    })
  }, [setUnreadCounts])

  useEffect(() => {
    return window.api.app.onLockStateChanged((next) => {
      setLocked(next)
    })
  }, [setLocked])

  useEffect(() => {
    return window.api.app.onToast((message) => showToast(message))
  }, [showToast])

  useEffect(() => {
    return window.api.app.onSettingsChanged((next) => {
      setSettings(next)
      applyDocumentTheme(next.theme)
      applySidebarDensity(next.sidebarDensity)
      applySidebarWidth(next.sidebarWidth)
      window.dispatchEvent(new CustomEvent('orbit:settings-changed', { detail: next }))
    })
  }, [setSettings])

  useEffect(() => {
    if (!window.api?.dashboard?.onSnapshotChanged) return
    const offSnapshot = window.api.dashboard.onSnapshotChanged((nextSnapshot) => {
      useDashboardStore.getState().applySnapshot(nextSnapshot)
    })
    const offProgress = window.api.dashboard.onSyncProgress?.((payload) => {
      useDashboardStore.getState().applyProgress?.(payload)
      if (payload.phase === 'complete' || payload.phase === 'error') {
        window.setTimeout(() => {
          void useDashboardStore.getState().loadSnapshot().catch(() => {})
        }, 250)
      }
    })
    return () => {
      offSnapshot()
      offProgress?.()
    }
  }, [])

  useEffect(() => {
    return window.api.profiles.onDeepLink(({ profileId, appId, teamId }) => {
      void (async () => {
        await activateProfile(profileId, viewportBounds())
        if (appId && APP_IDS.includes(appId)) {
          await selectApp(profileId, appId, viewportBounds())
          if (teamId) {
            await openWorkspace(profileId, appId, teamId, viewportBounds())
          }
        }
      })()
    })
  }, [activateProfile, selectApp, openWorkspace])

  useEffect(() => {
    let lastSent = 0
    const bump = (): void => {
      const now = Date.now()
      if (now - lastSent < 2500) return
      lastSent = now
      void window.api.app.reportActivity()
    }
    window.addEventListener('mousemove', bump, { passive: true })
    window.addEventListener('keydown', bump, { passive: true })
    return () => {
      window.removeEventListener('mousemove', bump)
      window.removeEventListener('keydown', bump)
    }
  }, [])
}
