import { useCallback, useEffect } from 'react'
import type { AppId } from '../../../shared/types'
import type { AppSettings } from '../../../shared/ipc-contract'
import { useProfileStore } from '../hooks/useProfiles'
import { useDashboardStore } from '../hooks/useDashboard'
import { nextPaint, viewportBounds } from './AppGeometry'
import { applySidebarWidth } from '../lib/workspace-theme'
import { sidebarToastFor } from '../lib/sidebar-toast'
import type { SettingsTabKey } from '../components/dashboard/UnifiedSettingsModal'

export interface UseAppNavigationProps {
  adminAuthenticated: boolean
  settings: AppSettings
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>
  sidebarCollapsedRef: React.MutableRefObject<boolean>
  toastTimerRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>
  showToast: (message: string | null, ms?: number) => void
  setToast: (message: string | null, ms?: number) => void
  showCosmicCard: boolean
  activeProfileId: string | null
  activeCompanyId?: string
  setActiveCustomLinkId: (id: string | null) => void
  setLocalAuthPhase: (phase: 'google' | 'slack' | null) => void
  setStatusLine: (line: string) => void
  lastAppByProfile: React.MutableRefObject<Record<string, AppId>>
  setUnifiedSettingsTab: (tab: SettingsTabKey) => void
  setUnifiedSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>
  unifiedSettingsOpen: boolean
  setCmdkOpen: React.Dispatch<React.SetStateAction<boolean>>
  cmdkOpen: boolean
  showObserverView: boolean
  setShowObserverView: (show: boolean) => void
  browserAuthBusy: boolean
  localAuthPhase: 'google' | 'slack' | null
  locked: boolean
  email: string
  setEmail: (email: string) => void
  setInitialNewProfileEmail: (email: string | null) => void
  setNewProfileModalOpen: (open: boolean) => void
}

export function useAppNavigation({
  adminAuthenticated,
  settings,
  setSettings,
  sidebarCollapsedRef,
  toastTimerRef,
  showToast,
  setToast,
  showCosmicCard,
  activeProfileId,
  activeCompanyId,
  setActiveCustomLinkId,
  setLocalAuthPhase,
  setStatusLine,
  lastAppByProfile,
  setUnifiedSettingsTab,
  setUnifiedSettingsOpen,
  unifiedSettingsOpen,
  setCmdkOpen,
  cmdkOpen,
  showObserverView,
  setShowObserverView,
  browserAuthBusy,
  localAuthPhase,
  locked,
  email,
  setEmail,
  setInitialNewProfileEmail,
  setNewProfileModalOpen
}: UseAppNavigationProps) {
  const {
    createProfile,
    loadProfiles,
    activateProfile,
    selectApp,
    startAppLogin,
    startGoogleAuth,
    openWorkspace
  } = useProfileStore()

  const closeDashboard = useDashboardStore((s) => s.closeDashboard)

  const setSidebarCollapsed = useCallback(
    (collapsed: boolean) => {
      void window.api.app.setSettings({ sidebarCollapsed: collapsed }).then((s) => {
        const previousCollapsed = sidebarCollapsedRef.current
        sidebarCollapsedRef.current = s.sidebarCollapsed
        setSettings(s)
        if (!s.sidebarCollapsed) {
          applySidebarWidth(s.sidebarWidth)
          if (toastTimerRef.current) {
            clearTimeout(toastTimerRef.current)
            toastTimerRef.current = null
          }
          setToast(null)
        } else {
          const message = sidebarToastFor(previousCollapsed, s.sidebarCollapsed)
          if (message) showToast(message, 6000)
        }
        window.dispatchEvent(new Event('resize'))
        window.dispatchEvent(new CustomEvent('layout-bounds-change'))
        const startTime = Date.now()
        const loop = (): void => {
          window.dispatchEvent(new CustomEvent('layout-bounds-change'))
          if (Date.now() - startTime < 420) {
            window.requestAnimationFrame(loop)
          }
        }
        window.requestAnimationFrame(loop)

        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            const bounds = viewportBounds()
            if (useProfileStore.getState().activeAppId && !showCosmicCard) {
              void window.api.profiles.updateBounds(bounds)
            }
          })
        })
      })
    },
    [showToast, showCosmicCard, setToast, sidebarCollapsedRef, toastTimerRef, setSettings]
  )

  const handleAddGoogle = useCallback(async () => {
    const hint = email.trim()
    setInitialNewProfileEmail(hint || null)
    setEmail('')
    setNewProfileModalOpen(true)
  }, [email, setEmail, setInitialNewProfileEmail, setNewProfileModalOpen])

  const handleSidebarResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault()
      const startX = e.clientX
      const startW = settings.sidebarWidth
      const target = e.currentTarget
      target.classList.add('is-dragging')
      document.body.classList.add('is-resizing-sidebar')
      target.setPointerCapture(e.pointerId)

      const onMove = (ev: PointerEvent): void => {
        const maxW = Math.max(900, Math.round(window.innerWidth * 0.6))
        const next = Math.min(maxW, Math.max(220, Math.round(startW + (ev.clientX - startX))))
        applySidebarWidth(next)
        setSettings((s) => (s.sidebarWidth === next ? s : { ...s, sidebarWidth: next }))
      }

      const onUp = (ev: PointerEvent): void => {
        target.releasePointerCapture(ev.pointerId)
        target.classList.remove('is-dragging')
        document.body.classList.remove('is-resizing-sidebar')
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
        const raw = getComputedStyle(document.documentElement).getPropertyValue('--sidebar-width')
        const width = Number.parseInt(raw, 10)
        const finalW = Number.isFinite(width) ? width : startW
        void window.api.app.setSettings({ sidebarWidth: finalW }).then((s) => {
          setSettings(s)
          applySidebarWidth(s.sidebarWidth)
        })
        window.requestAnimationFrame(() => {
          const bounds = viewportBounds()
          if (useProfileStore.getState().activeAppId) {
            void window.api.profiles.updateBounds(bounds)
          }
        })
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
    },
    [settings.sidebarWidth, setSettings]
  )

  const handleSelectProfile = useCallback(
    async (profileId: string | null) => {
      setActiveCustomLinkId(null)
      if (!profileId) {
        useProfileStore.setState({ activeProfileId: null, activeAppId: null })
        useDashboardStore.getState().setCosmicNavigation('all', null)
        return
      }
      if (profileId === activeProfileId) {
        return
      }
      const profile = useProfileStore.getState().profiles.find((p) => p.id === profileId)
      const lastApp = lastAppByProfile.current[profileId]
      if (lastApp && profile?.apps[lastApp].sessionStatus === 'signed-in') {
        await selectApp(profileId, lastApp, viewportBounds())
        return
      }
      await activateProfile(profileId, viewportBounds())
      setStatusLine('Choose Slack, Teams, or WhatsApp under the profile.')
    },
    [activeProfileId, activateProfile, selectApp, setActiveCustomLinkId, setStatusLine, lastAppByProfile]
  )

  const handleSelectCustomLink = useCallback(
    async (profileId: string, link: import('../../../shared/types').CustomLink) => {
      closeDashboard()
      setActiveCustomLinkId(link.id)
      useProfileStore.setState({ activeProfileId: profileId, activeAppId: null })
      const bounds = viewportBounds()
      await window.api.profiles.activateCustomLink(profileId, link.id, link.url, bounds)
      setStatusLine(`Viewing ${link.name} · ${link.url}`)
    },
    [closeDashboard, setActiveCustomLinkId, setStatusLine]
  )

  const handleSidebarSelectApp = useCallback(
    (profileId: string, appId: AppId) => {
      setActiveCustomLinkId(null)
      void (async () => {
        closeDashboard()
        const refreshed = useProfileStore.getState().profiles.find((p) => p.id === profileId)
        const signedIn = refreshed?.apps[appId].sessionStatus === 'signed-in'

        if (appId === 'slack') {
          if (!signedIn) {
            setLocalAuthPhase('slack')
            setStatusLine('Opening Chrome for Slack…')
            await nextPaint()
            try {
              await startAppLogin(profileId, appId, viewportBounds())
              const after = useProfileStore.getState().profiles.find((p) => p.id === profileId)
              if (after?.apps.slack.sessionStatus === 'signed-in') {
                await selectApp(profileId, 'slack', viewportBounds())
                lastAppByProfile.current[profileId] = 'slack'
                setStatusLine('Slack embedded — same Google browser session.')
              }
            } finally {
              setLocalAuthPhase(null)
            }
          } else {
            await selectApp(profileId, appId, viewportBounds())
            lastAppByProfile.current[profileId] = appId
            setStatusLine('Slack embedded in the right pane.')
          }
          return
        }

        await selectApp(profileId, appId, viewportBounds())
        lastAppByProfile.current[profileId] = appId
        setStatusLine(
          appId === 'teams'
            ? 'Microsoft sign-in opens in the right pane, then Teams.'
            : 'WhatsApp Web — scan the QR with your phone if prompted.'
        )
      })()
    },
    [closeDashboard, selectApp, startAppLogin, setActiveCustomLinkId, setLocalAuthPhase, setStatusLine, lastAppByProfile]
  )

  const handleCreateAndAuthProfile = useCallback(
    async (
      displayName: string,
      targetEmail: string,
      mode?: 'under_global' | 'individual' | 'both',
      forceReauth?: boolean
    ) => {
      const hint = targetEmail.trim()
      if (!hint) return
      setLocalAuthPhase('google')
      setStatusLine('Opening Chrome for Google authentication…')
      try {
        const profile = await createProfile(hint, activeCompanyId)
        const targetProfileId = profile.id
        const finalDisplayName = displayName.trim() || hint
        await window.api.profiles.setCustomName(profile.id, finalDisplayName)

        const scope = mode === 'under_global' ? 'global' : mode === 'both' ? 'both' : 'individual'
        await window.api.profiles.setAccountScope(targetProfileId, scope)
        await loadProfiles()

        const latest = useProfileStore.getState().profiles.find((p) => p.id === targetProfileId)
        const googleOk = latest?.googleAuthStatus === 'signed-in'

        if (googleOk && !forceReauth) {
          await activateProfile(targetProfileId, viewportBounds())
          setToast(
            mode === 'both'
              ? `Profile ${finalDisplayName} linked to Global & Individual accounts!`
              : mode === 'under_global'
                ? `Account ${finalDisplayName} linked to Global accounts!`
                : `Profile ${finalDisplayName} ready.`
          )
          return
        }

        useProfileStore.setState((s) => ({
          profiles: s.profiles.map((p) =>
            p.id === targetProfileId ? { ...p, googleAuthStatus: 'signing-in' } : p
          )
        }))
        await activateProfile(targetProfileId, viewportBounds())
        await nextPaint()
        await new Promise((r) => setTimeout(r, 50))
        setStatusLine('Waiting for Google / 2SV…')
        await startGoogleAuth(targetProfileId, viewportBounds())
        await loadProfiles()
        const updated = useProfileStore.getState().profiles.find((p) => p.id === targetProfileId)
        if (updated?.googleAuthStatus === 'signed-in') {
          setToast(
            mode === 'both'
              ? `Google verified! Account available in Global and Individual profiles.`
              : mode === 'under_global'
                ? `Google verified and added to Global Accounts!`
                : `Google verified! Profile ${displayName || hint} created.`
          )
          setStatusLine('Google done. Open Slack under this profile to continue.')
        } else if (!updated) {
          setStatusLine('Cancelled — unsigned profile removed.')
        } else {
          setStatusLine('Google sign-in did not finish. Try again.')
        }
      } catch (err) {
        setStatusLine(String(err))
      } finally {
        setLocalAuthPhase(null)
      }
    },
    [createProfile, activeCompanyId, loadProfiles, activateProfile, startGoogleAuth, setToast, setLocalAuthPhase, setStatusLine]
  )

  const handleCancelChrome = useCallback(() => {
    void window.api.profiles.cancelAuthBusy(activeProfileId ?? undefined)
    void window.api.profiles.cancelChromeEmbed()
    setLocalAuthPhase(null)
    setStatusLine('Cancelled.')
    void loadProfiles()
  }, [activeProfileId, loadProfiles, setLocalAuthPhase, setStatusLine])

  const handleOpenWorkspace = useCallback(
    (profileId: string, appId: AppId, teamId: string) => {
      closeDashboard()
      void (async () => {
        await openWorkspace(profileId, appId, teamId, viewportBounds())
        const profile = useProfileStore.getState().profiles.find((p) => p.id === profileId)
        const available = profile?.apps[appId].availableWorkspaces.find((w) => w.teamId === teamId)
        const pinned = profile?.apps[appId].pinnedWorkspaces.find((w) => w.teamId === teamId)
        const next = await window.api.app.pushRecent({
          profileId,
          appId,
          teamId,
          label:
            available?.lastChannelName?.trim() || available?.teamName || pinned?.teamName || teamId
        })
        setSettings(next)
      })()
    },
    [closeDashboard, openWorkspace, setSettings]
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!adminAuthenticated) return
      const meta = e.metaKey || e.ctrlKey
      if (meta && e.key === ',') {
        e.preventDefault()
        setUnifiedSettingsTab('general')
        setUnifiedSettingsOpen((o) => !o)
        return
      }
      if (meta && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        setSidebarCollapsed(!settings.sidebarCollapsed)
        return
      }
      if (meta && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdkOpen((o) => !o)
        return
      }
      if (meta && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        void window.api.app.lock()
        return
      }
      if (e.key === 'Escape') {
        if (unifiedSettingsOpen) {
          setUnifiedSettingsOpen(false)
          return
        }
        if (showObserverView) {
          setShowObserverView(false)
          return
        }
        if (cmdkOpen) {
          setCmdkOpen(false)
          return
        }
        if (browserAuthBusy || localAuthPhase) {
          e.preventDefault()
          handleCancelChrome()
        }
        return
      }
      if (!meta || locked) return
      if (e.key >= '1' && e.key <= '9' && !e.shiftKey) {
        const idx = Number(e.key) - 1
        const profile = useProfileStore.getState().profiles[idx]
        if (profile) {
          e.preventDefault()
          void handleSelectProfile(profile.id)
        }
        return
      }
      if (e.shiftKey && activeProfileId) {
        const k = e.key.toLowerCase()
        if (k === 's') {
          e.preventDefault()
          handleSidebarSelectApp(activeProfileId, 'slack')
        } else if (k === 't') {
          e.preventDefault()
          handleSidebarSelectApp(activeProfileId, 'teams')
        } else if (k === 'w') {
          e.preventDefault()
          handleSidebarSelectApp(activeProfileId, 'whatsapp')
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [
    adminAuthenticated,
    activeProfileId,
    browserAuthBusy,
    localAuthPhase,
    cmdkOpen,
    showObserverView,
    settings.sidebarCollapsed,
    locked,
    unifiedSettingsOpen,
    handleSelectProfile,
    handleSidebarSelectApp,
    handleCancelChrome,
    setSidebarCollapsed,
    setUnifiedSettingsTab,
    setUnifiedSettingsOpen,
    setCmdkOpen,
    setShowObserverView
  ])

  return {
    setSidebarCollapsed,
    handleAddGoogle,
    handleSidebarResizeStart,
    handleSelectProfile,
    handleSelectCustomLink,
    handleSidebarSelectApp,
    handleCreateAndAuthProfile,
    handleCancelChrome,
    handleOpenWorkspace
  }
}
