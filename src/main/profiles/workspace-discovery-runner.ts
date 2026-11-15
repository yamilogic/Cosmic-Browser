import type { WebContentsView } from 'electron'
import type { AppId, AvailableWorkspace, DiscoveredWorkspace } from '../../shared/types'
import { log } from '../logging'
import {
  DISCOVER_TEAMS_WORKSPACES_SCRIPT,
  DISCOVER_WORKSPACES_SCRIPT,
  normalizeDiscoveredWorkspaces,
  normalizeTeamsDiscoveredWorkspaces
} from './discover-workspaces'
import {
  TEAMS_HOME_URL,
  homeUrlForApp,
  isMicrosoftSignedOutUrl,
  isTeamsSignedInUrl,
  normalizeTeamsOpenUrl
} from './session-partition'
import {
  parseSlackClientPath,
  slackClientUrlForConversation
} from '../../shared/slack-url'

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export interface WorkspaceDiscoveryContext {
  getOrCreate: (profileId: string, appId: AppId) => WebContentsView
  getView: (key: string) => WebContentsView | undefined
  getCurrentTeamId: (profileId: string, appId: AppId) => string | null
  getCurrentUrl: (profileId: string, appId: AppId) => string | null
  readPageTitle: (profileId: string, appId: AppId) => Promise<string | null>
  navigateToWorkspace: (
    profileId: string,
    appId: AppId,
    input: { teamId: string; openUrl?: string; teamDomain?: string; teamName?: string }
  ) => Promise<string>
}

export class WorkspaceDiscoveryRunner {
  constructor(private readonly ctx: WorkspaceDiscoveryContext) {}

  async waitForSlackTeamId(profileId: string, timeoutMs: number): Promise<string | null> {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      const teamId = this.ctx.getCurrentTeamId(profileId, 'slack')
      if (teamId) {
        return teamId
      }
      await sleep(250)
    }
    return this.ctx.getCurrentTeamId(profileId, 'slack')
  }

  async waitForTeamsLoggedIn(profileId: string, timeoutMs: number): Promise<boolean> {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      const url = this.ctx.getCurrentUrl(profileId, 'teams')
      if (url && isTeamsSignedInUrl(url)) {
        return true
      }
      await sleep(250)
    }
    const url = this.ctx.getCurrentUrl(profileId, 'teams')
    return Boolean(url && isTeamsSignedInUrl(url))
  }

  /** After Microsoft login in the same partition, force embed back onto Teams app. */
  async ensureTeamsAppLoaded(profileId: string): Promise<void> {
    const view = this.ctx.getOrCreate(profileId, 'teams')
    if (view.webContents.isDestroyed()) {
      return
    }
    const url = view.webContents.getURL()
    if (!url || isMicrosoftSignedOutUrl(url) || !isTeamsSignedInUrl(url)) {
      log.info('reloading Teams embed after auth', { profileId, from: url?.slice(0, 120) })
      await view.webContents.loadURL(TEAMS_HOME_URL)
    }
  }

  async discoverWorkspaces(profileId: string, appId: AppId): Promise<DiscoveredWorkspace[]> {
    const view = this.ctx.getView(`${profileId}:${appId}`) ?? this.ctx.getOrCreate(profileId, appId)
    if (view.webContents.isDestroyed()) {
      return []
    }
    try {
      const script =
        appId === 'teams' ? DISCOVER_TEAMS_WORKSPACES_SCRIPT : DISCOVER_WORKSPACES_SCRIPT
      const raw = await view.webContents.executeJavaScript(script, true)
      return appId === 'teams'
        ? normalizeTeamsDiscoveredWorkspaces(raw)
        : normalizeDiscoveredWorkspaces(raw)
    } catch (err) {
      log.warn('discover workspaces failed', { profileId, appId, err: String(err) })
      return []
    }
  }

  async syncWorkspaces(profileId: string, appId: AppId): Promise<AvailableWorkspace[]> {
    if (appId === 'whatsapp') {
      return []
    }
    const view = this.ctx.getOrCreate(profileId, appId)
    let candidates = await this.discoverWorkspaces(profileId, appId)

    if (candidates.length === 0) {
      try {
        await view.webContents.loadURL(homeUrlForApp(appId))
        await sleep(2000)
        candidates = await this.discoverWorkspaces(profileId, appId)
      } catch (err) {
        log.warn('sync bootstrap navigation failed', { profileId, appId, err: String(err) })
      }
    }

    const now = new Date().toISOString()
    const collected: AvailableWorkspace[] = []
    const seen = new Set<string>()

    for (const candidate of candidates) {
      try {
        let teamId = candidate.teamId
        let teamName = candidate.teamName
        const teamDomain = candidate.teamDomain
        let openUrl = candidate.openUrl

        if (appId === 'slack') {
          if (!teamId) {
            teamId = await this.ctx.navigateToWorkspace(profileId, appId, {
              teamId: teamDomain ? `domain:${teamDomain}` : 'pending',
              openUrl: candidate.openUrl,
              teamDomain,
              teamName: candidate.teamName
            })
            teamName = (await this.ctx.readPageTitle(profileId, appId)) || candidate.teamName || teamId
            const landed = this.ctx.getCurrentUrl(profileId, appId)
            const loc = landed ? parseSlackClientPath(landed) : null
            openUrl = slackClientUrlForConversation(teamId, loc?.conversationId)
          } else {
            const loc = parseSlackClientPath(candidate.openUrl || '')
            openUrl = slackClientUrlForConversation(teamId, loc?.conversationId)
          }
        } else {
          // Teams: only real tenants or a single personal home session — never hash random URLs.
          if (!teamId || (/^teams-/i.test(teamId) && teamId !== 'teams-home')) {
            continue
          }
          openUrl = normalizeTeamsOpenUrl(candidate.openUrl || TEAMS_HOME_URL)
          if (teamId === 'teams-home') {
            openUrl = TEAMS_HOME_URL
            const readName = await this.ctx.readPageTitle(profileId, appId)
            teamName =
              (readName && !/^microsoft teams$/i.test(readName) ? readName : null) ||
              (candidate.teamName && !/^microsoft teams$/i.test(candidate.teamName)
                ? candidate.teamName
                : null) ||
              'Personal'
          } else {
            try {
              await this.ctx.navigateToWorkspace(profileId, appId, {
                teamId,
                openUrl,
                teamName: candidate.teamName
              })
              const readName = await this.ctx.readPageTitle(profileId, appId)
              teamName =
                (readName && !/^microsoft teams$/i.test(readName) ? readName : null) ||
                (candidate.teamName && !/^microsoft teams$/i.test(candidate.teamName)
                  ? candidate.teamName
                  : null) ||
                `Org ${teamId.replace(/^tenant-/i, '').slice(0, 8)}`
              openUrl = this.ctx.getCurrentUrl(profileId, appId) || openUrl
            } catch {
              openUrl = candidate.openUrl || TEAMS_HOME_URL
              teamName =
                candidate.teamName && !/^microsoft teams$/i.test(candidate.teamName)
                  ? candidate.teamName
                  : `Org ${String(teamId)
                      .replace(/^tenant-/i, '')
                      .slice(0, 8)}`
            }
          }
        }

        if (!teamId || seen.has(teamId)) {
          continue
        }
        seen.add(teamId)
        collected.push({
          teamId,
          teamName: teamName || teamId,
          openUrl,
          lastSeenAt: now,
          ...(teamDomain ? { teamDomain } : {})
        })
      } catch (err) {
        log.warn('sync candidate failed', {
          profileId,
          appId,
          candidate: candidate.openUrl,
          err: String(err)
        })
      }
    }

    log.info('workspace sync finished', { profileId, appId, count: collected.length })
    return collected.map((ws) => {
      // Prefer human names over bare ids when we already have a better label elsewhere
      if (appId === 'slack' && ws.teamName === ws.teamId && ws.teamDomain) {
        return { ...ws, teamName: ws.teamDomain }
      }
      return ws
    })
  }
}
