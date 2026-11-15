import type { WebContentsView } from 'electron'
import type { AppId } from '../../shared/types'

export function cardViewKey(projectId: string, appId: AppId): string {
  return `card:${projectId}:${appId}`
}

export function viewKey(profileId: string, appId: AppId): string {
  return `${profileId}:${appId}`
}

export function isLoadedForApp(v: WebContentsView | null | undefined, appId: AppId): boolean {
  if (!v || v.webContents.isDestroyed()) return false
  try {
    const url = v.webContents.getURL() || ''
    if (!url || url === 'about:blank') return false
    if (appId === 'teams') {
      return (
        url.includes('teams.live.com') ||
        url.includes('teams.microsoft.com') ||
        url.includes('teams.cloud.microsoft')
      )
    }
    if (appId === 'whatsapp') {
      return url.includes('web.whatsapp.com')
    }
    if (appId === 'slack') {
      return url.includes('slack.com')
    }
    return true
  } catch {
    return false
  }
}

export function resolveViewForApp(
  views: Map<string, WebContentsView>,
  cardEmbedKey: string | null,
  appId: AppId,
  projectId?: string,
  profileId?: string
): WebContentsView | null {
  // 1. If currently embedded card view matches this appId and is loaded, prioritize it
  if (cardEmbedKey) {
    const activeCardView = views.get(cardEmbedKey)
    if (
      activeCardView &&
      !activeCardView.webContents.isDestroyed() &&
      (cardEmbedKey.endsWith(`-${appId}`) || cardEmbedKey.includes(`-${appId}`)) &&
      (!projectId || cardEmbedKey.includes(projectId))
    ) {
      if (isLoadedForApp(activeCardView, appId)) {
        return activeCardView
      }
    }
  }

  // 2. Check card view for project if loaded
  if (projectId) {
    const cardView = views.get(cardViewKey(projectId, appId))
    if (cardView && !cardView.webContents.isDestroyed() && isLoadedForApp(cardView, appId)) {
      return cardView
    }
  }

  // 3. Check profile view if loaded
  if (profileId) {
    const profileView = views.get(viewKey(profileId, appId))
    if (profileView && !profileView.webContents.isDestroyed() && isLoadedForApp(profileView, appId)) {
      return profileView
    }
  }

  // 4. Check any view for this appId that is loaded
  for (const [key, view] of views.entries()) {
    if (
      (key.endsWith(`:${appId}`) || key.includes(`-${appId}`)) &&
      !view.webContents.isDestroyed() &&
      isLoadedForApp(view, appId)
    ) {
      return view
    }
  }

  // 5. Fallback if not yet loaded: project cardView first, then profileView
  if (projectId) {
    const cardView = views.get(cardViewKey(projectId, appId))
    if (cardView && !cardView.webContents.isDestroyed()) return cardView
  }
  if (profileId) {
    const profileView = views.get(viewKey(profileId, appId))
    if (profileView && !profileView.webContents.isDestroyed()) return profileView
  }

  // 6. Final fallback: any view matching appId
  for (const [key, view] of views.entries()) {
    if (
      (key.endsWith(`:${appId}`) || key.includes(`-${appId}`)) &&
      !view.webContents.isDestroyed()
    ) {
      return view
    }
  }
  return null
}
