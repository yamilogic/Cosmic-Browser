import type { ViewportBounds } from '../../../shared/types'

export function viewportBounds(): ViewportBounds {
  const el = document.querySelector('[data-testid="slack-viewport"]')
  const rect = el?.getBoundingClientRect()
  if (rect && rect.width >= 40 && rect.height >= 40) {
    return {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height)
    }
  }
  const sidebarShell = document.querySelector('.sidebar-shell') as HTMLElement | null
  const sidebarRail = document.querySelector('.sidebar-rail') as HTMLElement | null
  const railW =
    sidebarShell && sidebarShell.offsetWidth > 0
      ? sidebarShell.offsetWidth
      : sidebarRail && sidebarRail.offsetWidth > 0
        ? sidebarRail.offsetWidth
        : 48
  const topbar = document.querySelector('.cosmic-topbar') || document.querySelector('.app-topbar')
  const topH = topbar?.getBoundingClientRect().height ?? 76
  const rightSidebar = document.querySelector('.right-tab-action-sidebar')
  const rightW = rightSidebar?.getBoundingClientRect().width ?? 0
  return {
    x: Math.round(railW),
    y: Math.round(topH),
    width: Math.max(40, Math.round(window.innerWidth - railW - rightW)),
    height: Math.max(40, Math.round(window.innerHeight - topH))
  }
}

export function splitBounds(): { primary: ViewportBounds; secondary: ViewportBounds } {
  const full = viewportBounds()
  const half = Math.floor(full.width / 2)
  return {
    primary: { ...full, width: half },
    secondary: { ...full, x: full.x + half, width: full.width - half }
  }
}

export function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })
}
