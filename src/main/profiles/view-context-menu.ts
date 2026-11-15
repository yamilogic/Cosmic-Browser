import { Menu, MenuItem, type BrowserWindow, type WebContentsView } from 'electron'
import type { PassiveNetworkMonitor } from '../network/passive-network-monitor'

export function wireNetworkAndContextMenu(
  view: WebContentsView,
  partitionKey: string,
  networkMonitor: PassiveNetworkMonitor | null,
  getMainWindowFn: (() => BrowserWindow | null) | null
): void {
  if (networkMonitor) {
    networkMonitor.attachToSession(view.webContents.session, partitionKey)
  }

  view.webContents.on('context-menu', (_event, params) => {
    const menu = new Menu()

    menu.append(
      new MenuItem({
        label: 'Inspect Element',
        click: () => {
          view.webContents.inspectElement(params.x, params.y)
          if (!view.webContents.isDevToolsOpened()) {
            view.webContents.openDevTools({ mode: 'detach' })
          }
        }
      })
    )

    menu.append(new MenuItem({ type: 'separator' }))

    menu.append(
      new MenuItem({
        label: '⚡ View Live APIs (GET/POST/PUT/DELETE)',
        click: () => {
          const win = getMainWindowFn ? getMainWindowFn() : null
          if (win && !win.isDestroyed()) {
            win.webContents.send('open-live-api-drawer', { partitionKey, tab: 'apis' })
          }
        }
      })
    )

    menu.append(
      new MenuItem({
        label: '📜 View Page Activity Logs',
        click: () => {
          const win = getMainWindowFn ? getMainWindowFn() : null
          if (win && !win.isDestroyed()) {
            win.webContents.send('open-live-api-drawer', { partitionKey, tab: 'logs' })
          }
        }
      })
    )

    menu.append(
      new MenuItem({
        label: '🔑 Inspect Auth & Session Tokens',
        click: () => {
          const win = getMainWindowFn ? getMainWindowFn() : null
          if (win && !win.isDestroyed()) {
            win.webContents.send('open-live-api-drawer', { partitionKey, tab: 'auth' })
          }
        }
      })
    )

    menu.append(new MenuItem({ type: 'separator' }))

    menu.append(
      new MenuItem({
        label: 'Reload Page',
        accelerator: 'CmdOrCtrl+R',
        click: () => view.webContents.reload()
      })
    )

    menu.popup()
  })
}
