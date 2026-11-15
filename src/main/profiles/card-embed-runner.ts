import { WebContentsView } from 'electron'
import type { AppId } from '../../shared/types'
import { log } from '../logging'
import {
  SLACK_CLIENT_URL,
  TEAMS_HOME_URL,
  WHATSAPP_WEB_URL
} from './session-partition'

export async function navigateCardEmbedApp(
  view: WebContentsView,
  appId: AppId,
  effectiveTeam: string,
  profileId: string,
  projectId: string | undefined,
  navigateToWorkspaceFn: (
    profileId: string,
    appId: AppId,
    input: { teamId: string }
  ) => Promise<string>
): Promise<void> {
  if (appId === 'slack') {
    const isRealTeamId = Boolean(effectiveTeam && /^T[A-Z0-9]+$/i.test(effectiveTeam))
    const currentUrl = view.webContents.getURL()
    if (isRealTeamId) {
      if (!currentUrl || !currentUrl.includes(effectiveTeam)) {
        if (projectId) {
          void view.webContents.loadURL(`https://app.slack.com/client/${effectiveTeam}`)
        } else {
          try {
            await navigateToWorkspaceFn(profileId, 'slack', { teamId: effectiveTeam })
          } catch (err) {
            log.warn('Card live slack navigate failed or partially loaded', {
              profileId,
              teamId: effectiveTeam,
              err: String(err)
            })
          }
        }
      }
    } else {
      if (!currentUrl || !currentUrl.includes('slack.com') || currentUrl.includes('/client/team')) {
        void view.webContents.loadURL(SLACK_CLIENT_URL)
      }
    }
  } else if (appId === 'whatsapp') {
    const currentUrl = view.webContents.getURL()
    if (!currentUrl || !currentUrl.includes('web.whatsapp.com')) {
      void view.webContents.loadURL(WHATSAPP_WEB_URL)
    }
  } else if (appId === 'teams') {
    const currentUrl = view.webContents.getURL() || ''
    const isKnownTeamsHost =
      currentUrl.includes('teams.microsoft.com') ||
      currentUrl.includes('teams.live.com') ||
      currentUrl.includes('login.microsoftonline.com') ||
      currentUrl.includes('login.live.com') ||
      currentUrl.includes('account.live.com') ||
      currentUrl.includes('login.microsoft.com')
    if (!currentUrl || currentUrl === 'about:blank' || !isKnownTeamsHost) {
      void view.webContents.loadURL(TEAMS_HOME_URL)
    }
  }
}

export function createCardWebEmbedView(
  profileId: string,
  linkId: string,
  url: string
): WebContentsView {
  const view = new WebContentsView({
    webPreferences: {
      partition: `persist:profile-${profileId || 'default'}-link-${linkId}`,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  view.setBackgroundColor('#0C0D11')
  view.webContents.setWindowOpenHandler(({ url: openUrl }) => {
    void view.webContents.loadURL(openUrl)
    return { action: 'deny' }
  })
  void view.webContents.loadURL(url)
  return view
}
