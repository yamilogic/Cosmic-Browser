import type { WebContentsView } from 'electron'
import type { AppId } from '../../shared/types'
import { parseUnreadFromTitle, READ_PAGE_UNREAD_SCRIPT, unreadKey } from './unread-from-title'

export function viewKey(profileId: string, appId: AppId): string {
  return `${profileId}:${appId}`
}

export class ViewUnreadPoller {
  private unreadHandler: ((counts: Record<string, number>) => void) | null = null
  private readonly unreadCounts = new Map<string, number>()
  private readonly unreadWired = new Set<string>()
  private unreadPollTimer: ReturnType<typeof setInterval> | null = null
  private unreadEmitTimer: ReturnType<typeof setTimeout> | null = null
  private unreadPollInFlight = false

  constructor(private readonly getViews: () => Map<string, WebContentsView>) {}

  setUnreadHandler(handler: ((counts: Record<string, number>) => void) | null): void {
    this.unreadHandler = handler
    if (handler) {
      void this.pollAllUnread()
      this.emitUnread()
      if (!this.unreadPollTimer) {
        this.unreadPollTimer = setInterval(() => void this.pollAllUnread(), 2_000)
      }
    } else if (this.unreadPollTimer) {
      clearInterval(this.unreadPollTimer)
      this.unreadPollTimer = null
    }
  }

  getUnreadCounts(): Record<string, number> {
    return Object.fromEntries(this.unreadCounts)
  }

  emitUnread(): void {
    this.unreadHandler?.(this.getUnreadCounts())
  }

  scheduleEmitUnread(): void {
    if (this.unreadEmitTimer) return
    this.unreadEmitTimer = setTimeout(() => {
      this.unreadEmitTimer = null
      this.emitUnread()
    }, 120)
  }

  setUnread(profileId: string, appId: AppId, count: number, emit = true): boolean {
    const key = unreadKey(profileId, appId)
    const prev = this.unreadCounts.get(key) ?? 0
    const next = Math.max(0, count)
    if (prev === next) return false
    this.unreadCounts.set(key, next)
    if (emit) this.scheduleEmitUnread()
    return true
  }

  async pollAllUnread(): Promise<void> {
    if (this.unreadPollInFlight) return
    this.unreadPollInFlight = true
    let changed = false
    try {
      const views = this.getViews()
      for (const [key, view] of views) {
        if (view.webContents.isDestroyed()) continue
        if (key.startsWith('link:')) continue
        let profileId: string
        let appId: AppId

        if (key.startsWith('card:')) {
          const parts = key.split(':')
          if (parts.length < 3) continue
          profileId = parts.slice(0, 2).join(':')
          appId = parts[2] as AppId
        } else {
          const sep = key.lastIndexOf(':')
          if (sep < 0) continue
          profileId = key.slice(0, sep)
          appId = key.slice(sep + 1) as AppId
        }
        if (!profileId || !appId) continue
        try {
          const title = view.webContents.getTitle()
          let count = parseUnreadFromTitle(title, appId)
          try {
            const fromPage = (await view.webContents.executeJavaScript(
              READ_PAGE_UNREAD_SCRIPT,
              true
            )) as unknown
            if (typeof fromPage === 'number' && fromPage >= 0) {
              count = fromPage
            }
          } catch {
            /* page may not be ready */
          }
          if (this.setUnread(profileId, appId, count, false)) {
            changed = true
          }
        } catch {
          /* ignore */
        }
      }
      if (changed) this.emitUnread()
    } finally {
      this.unreadPollInFlight = false
    }
  }

  wireUnread(profileId: string, appId: AppId, view: WebContentsView): void {
    const key = viewKey(profileId, appId)
    if (this.unreadWired.has(key)) return
    this.unreadWired.add(key)
    const apply = (): void => {
      if (view.webContents.isDestroyed()) return
      void this.pollAllUnread()
    }
    view.webContents.on('page-title-updated', apply)
    view.webContents.on('did-finish-load', apply)
    view.webContents.on('dom-ready', apply)
    apply()
  }

  destroy(): void {
    if (this.unreadPollTimer) {
      clearInterval(this.unreadPollTimer)
      this.unreadPollTimer = null
    }
    if (this.unreadEmitTimer) {
      clearTimeout(this.unreadEmitTimer)
      this.unreadEmitTimer = null
    }
    this.unreadCounts.clear()
    this.unreadWired.clear()
  }
}
