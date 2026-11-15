import type { WebContentsView } from 'electron'
import type { AppId } from '../../shared/types'
import {
  READ_SLACK_CONTEXT_SCRIPT,
  READ_SLACK_WORKSPACE_NAME_SCRIPT,
  READ_TEAMS_ORG_NAME_SCRIPT
} from './discover-workspaces'

export async function readSlackContextFromView(
  view: WebContentsView | null | undefined
): Promise<{ workspaceName: string | null; channelName: string | null }> {
  if (!view || view.webContents.isDestroyed()) {
    return { workspaceName: null, channelName: null }
  }
  try {
    const raw = (await view.webContents.executeJavaScript(READ_SLACK_CONTEXT_SCRIPT, true)) as {
      workspaceName?: unknown
      channelName?: unknown
    }
    const workspaceName =
      typeof raw?.workspaceName === 'string' && raw.workspaceName.trim()
        ? raw.workspaceName.trim()
        : null
    const channelName =
      typeof raw?.channelName === 'string' && raw.channelName.trim()
        ? raw.channelName.trim()
        : null
    return { workspaceName, channelName }
  } catch {
    return { workspaceName: null, channelName: null }
  }
}

export async function readPageTitleFromView(
  view: WebContentsView | null | undefined,
  appId: AppId
): Promise<string | null> {
  if (!view || view.webContents.isDestroyed()) {
    return null
  }
  try {
    const script =
      appId === 'teams' ? READ_TEAMS_ORG_NAME_SCRIPT : READ_SLACK_WORKSPACE_NAME_SCRIPT
    const name = await view.webContents.executeJavaScript(script, true)
    if (typeof name === 'string' && name.trim()) {
      return name.trim()
    }
    const title = await view.webContents.executeJavaScript(
      `document.title.replace(/\\s*[—–-|]\\s*(Slack|Microsoft Teams|Teams)\\s*$/i, '').trim()`,
      true
    )
    return typeof title === 'string' && title.trim() ? title.trim() : null
  } catch {
    return null
  }
}
