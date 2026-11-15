import type { WebContentsView } from 'electron'
import type { AppId, WorkspaceThemePayload } from '../../shared/types'
import { log } from '../logging'
import { SAMPLE_SLACK_THEME_SCRIPT } from './theme-sample'

export class ViewThemeSampler {
  private themeHandler: ((payload: WorkspaceThemePayload) => void) | null = null
  private themeSampleTimer: ReturnType<typeof setTimeout> | null = null
  private lastEmittedThemeKey: string | null = null

  constructor(
    private readonly getView: (key: string) => WebContentsView | undefined,
    private readonly getActiveKey: () => string | null
  ) {}

  setThemeHandler(handler: ((payload: WorkspaceThemePayload) => void) | null): void {
    this.themeHandler = handler
  }

  sampleAndEmitSlackTheme(profileId: string, teamId?: string): void {
    if (this.themeSampleTimer) {
      clearTimeout(this.themeSampleTimer)
      this.themeSampleTimer = null
    }
    this.themeSampleTimer = setTimeout(() => {
      this.themeSampleTimer = null
      void this.runSlackThemeSample(profileId, teamId)
    }, 450)
  }

  private async runSlackThemeSample(profileId: string, teamId?: string): Promise<void> {
    if (!this.themeHandler) return
    const slackKey = `${profileId}:slack`
    const view = this.getView(slackKey)
    if (!view || view.webContents.isDestroyed()) return
    if (this.getActiveKey() !== slackKey) return

    try {
      const raw = (await view.webContents.executeJavaScript(SAMPLE_SLACK_THEME_SCRIPT, true)) as {
        accent?: string
        sidebar?: string
        mode?: string
      }
      const accentRaw =
        typeof raw?.accent === 'string' && /^#[0-9a-f]{6}$/i.test(raw.accent)
          ? raw.accent
          : '#7a6b8a'
      const sidebarRaw =
        typeof raw?.sidebar === 'string' && /^#[0-9a-f]{6}$/i.test(raw.sidebar)
          ? raw.sidebar
          : '#1a1820'
      const mode: 'light' | 'dark' = raw?.mode === 'light' ? 'light' : 'dark'

      const hexLum = (hex: string): number => {
        const r = Number.parseInt(hex.slice(1, 3), 16) / 255
        const g = Number.parseInt(hex.slice(3, 5), 16) / 255
        const b = Number.parseInt(hex.slice(5, 7), 16) / 255
        const f = (c: number): number =>
          c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
      }
      const accent = hexLum(accentRaw) > 0.72 ? '#7a6b8a' : accentRaw
      const sidebar =
        hexLum(sidebarRaw) > 0.72 ? (mode === 'light' ? '#ebe6ef' : '#1a1820') : sidebarRaw
      const key = `${profileId}|${teamId ?? ''}|${accent}|${sidebar}|${mode}`
      if (key === this.lastEmittedThemeKey) return
      this.lastEmittedThemeKey = key
      this.themeHandler({
        profileId,
        appId: 'slack',
        teamId,
        accent,
        sidebar,
        mode
      })
      log.info('slack theme sampled', { profileId, teamId, accent, sidebar, mode })
    } catch (err) {
      log.warn('slack theme sample failed', { profileId, err: String(err) })
    }
  }

  emitDefaultTheme(profileId: string, appId: AppId | 'default' = 'default'): void {
    const payload: WorkspaceThemePayload =
      appId === 'teams'
        ? {
            profileId,
            appId,
            accent: '#6264a7',
            sidebar: '#1b1f3b',
            mode: 'dark'
          }
        : appId === 'whatsapp'
          ? {
              profileId,
              appId,
              accent: '#25d366',
              sidebar: '#111b21',
              mode: 'dark'
            }
          : appId === 'slack'
            ? {
                profileId,
                appId,
                accent: '#7a6b8a',
                sidebar: '#1a1820',
                mode: 'dark'
              }
            : {
                profileId,
                appId: 'default',
                accent: '#2bac76',
                sidebar: '#141a24'
              }
    const key = `${payload.appId}|${payload.accent}|${payload.sidebar}|${payload.mode ?? ''}`
    if (key === this.lastEmittedThemeKey) return
    this.lastEmittedThemeKey = key
    this.themeHandler?.(payload)
  }

  resetLastEmittedThemeKey(): void {
    this.lastEmittedThemeKey = null
  }

  destroy(): void {
    if (this.themeSampleTimer) {
      clearTimeout(this.themeSampleTimer)
      this.themeSampleTimer = null
    }
  }
}
