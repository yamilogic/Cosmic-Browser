import type {
  DashboardProject,
  DashboardProjectActivity,
  ProjectDashboardRules
} from '../../shared/dashboard-contract'
import type { AppSettings } from '../../shared/ipc-contract'
import type { DashboardDeltaStore } from './delta-store'
import { buildProjectActivity, type ActivityInputRow } from './activity-summary'
import { resolveProjectMessageSources } from './message-sources'
import { slackUserCache } from './slack-api-client'
import type { ChatWorkspaceContext } from './chat-service'

export const ACTIVITY_WINDOW_DAYS = 14
export const ACTIVITY_CHANNEL_CAP = 200
export const ACTIVITY_CACHE_TTL_MS = 500

export function emptyActivity(): DashboardProjectActivity {
  return {
    recent: [],
    latestClientAt: null,
    latestOursAt: null,
    ballInCourt: null,
    participants: [],
    channels: [],
    counts14d: { client: 0, ours: 0 }
  }
}

export function isPlatformAllowedOnDashboard(
  platform: 'slack' | 'teams' | 'whatsapp',
  rules?: ProjectDashboardRules,
  settings?: AppSettings | null
): boolean {
  const cardSetting = rules?.platforms?.[platform] ?? 'inherit'
  if (cardSetting === 'on') return true
  if (cardSetting === 'off') return false
  if (settings) {
    if (platform === 'slack') return settings.showDashboardSlack ?? true
    if (platform === 'teams') return settings.showDashboardTeams ?? true
    if (platform === 'whatsapp') return settings.showDashboardWhatsApp ?? true
  }
  return true
}

export interface ActivityFetchDeps {
  now: number
  project: DashboardProject
  deltaStore: DashboardDeltaStore
  teamWorkspaceConnection: { profileId: string; teamId: string; token?: string | null; channels: any[] } | null
  appSettings: AppSettings | null
  getToken: (project: DashboardProject) => Promise<string | null>
  getWorkspaceContext: (
    project: DashboardProject,
    token: string,
    identity: { profileId: string; teamId: string }
  ) => Promise<ChatWorkspaceContext | null>
}

export async function fetchProjectActivity(deps: ActivityFetchDeps): Promise<DashboardProjectActivity> {
  const { now, project, deltaStore, teamWorkspaceConnection, appSettings, getToken, getWorkspaceContext } = deps
  const rows: ActivityInputRow[] = []
  const cutoff = now - ACTIVITY_WINDOW_DAYS * 24 * 60 * 60_000

  const resolved = resolveProjectMessageSources(project, {
    ourSlack: teamWorkspaceConnection
      ? {
          profileId: teamWorkspaceConnection.profileId,
          teamId: teamWorkspaceConnection.teamId,
          channels: teamWorkspaceConnection.channels
        }
      : null
  })

  for (const workspace of resolved) {
    let platform: 'slack' | 'teams' | 'whatsapp' = 'slack'
    if (workspace.projectSourceId) {
      const matchingSource = (project.sources ?? []).find((s) => s.id === workspace.projectSourceId)
      if (
        matchingSource?.platform === 'whatsapp' ||
        matchingSource?.platform === 'teams' ||
        matchingSource?.platform === 'slack'
      ) {
        platform = matchingSource.platform
      }
    } else if (workspace.origin === 'our-slack') {
      platform = 'slack'
    } else if (workspace.teamId?.startsWith('wa_') || workspace.profileId?.includes('whatsapp')) {
      platform = 'whatsapp'
    } else if (workspace.teamId?.startsWith('teams_') || workspace.profileId?.includes('teams')) {
      platform = 'teams'
    }

    if (!isPlatformAllowedOnDashboard(platform, project.dashboardRules, appSettings)) {
      continue
    }

    let context: ChatWorkspaceContext | null = null
    const token =
      workspace.origin === 'our-slack'
        ? teamWorkspaceConnection?.token
        : await getToken(project)
    if (token && platform === 'slack') {
      try {
        context = await getWorkspaceContext(project, token, {
          profileId: workspace.profileId,
          teamId: workspace.teamId
        })
      } catch {
        // names fall back to Slack ids
      }
    }

    const selfUserId =
      workspace.source === 'client'
        ? (project.selfUserId ?? context?.selfUserId ?? null)
        : (context?.selfUserId ?? null)

    for (const channel of workspace.channels) {
      const delta = await deltaStore.load(
        workspace.profileId,
        workspace.teamId,
        channel.channelId
      )
      const messages = (delta?.messages ?? [])
        .filter((msg) => {
          const ms = Number(msg.ts) * 1000
          return Number.isFinite(ms) && ms >= cutoff
        })
        .slice(-ACTIVITY_CHANNEL_CAP)

      for (const msg of messages) {
        const rawUser = msg.user ?? ''
        const isSlackId = /^U[A-Z0-9_]+$/.test(rawUser)
        const resolvedName =
          context?.names.get(rawUser) ||
          slackUserCache.get(rawUser) ||
          (!isSlackId && rawUser ? rawUser : undefined)
        const isMine = Boolean(
          selfUserId && (rawUser === selfUserId || rawUser === 'You' || rawUser === 'me')
        )
        const fallbackName = project.name?.includes('Ashutosh')
          ? 'Ashutosh'
          : rawUser || (platform === 'whatsapp' ? 'WhatsApp Contact' : 'Unknown')
        rows.push({
          source: workspace.source,
          platform,
          channelId: channel.channelId,
          channelName: channel.channelName,
          ts: msg.ts,
          userId: rawUser,
          userName: resolvedName || (isMine ? 'You' : fallbackName),
          isMine,
          text: msg.text ?? '',
          permalink: msg.permalink,
          subtype: msg.subtype
        })
      }
    }
  }

  return buildProjectActivity({ rows, now })
}
