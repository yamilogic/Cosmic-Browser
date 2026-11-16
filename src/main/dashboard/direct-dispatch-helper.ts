import type { WebContentsView } from 'electron'
import type {
  DashboardChatMessage,
  DashboardProject,
  DashboardSendMessageResult,
  DashboardSource,
  ProjectSource
} from '../../shared/dashboard-contract'
import type { DashboardDeltaStore } from './delta-store'
import { isSlackChannelId } from './slack-send-errors'

export interface DirectDispatchParams {
  project: DashboardProject
  browserSource: ProjectSource
  monitor: { channelId: string; channelName: string }
  text: string
  source: DashboardSource
  workspace: { profileId?: string; teamId?: string }
  deltaStore: DashboardDeltaStore
  /** Live Slack views for this card/profile: they hold the freshest session credentials. */
  getViews?: () => Array<WebContentsView | null | undefined>
  log?: (msg: string) => void
  toChatMessage: (
    project: DashboardProject,
    channel: { channelId: string; channelName: string },
    msg: { ts: string; user?: string; text: string },
    context: null,
    source: DashboardSource
  ) => DashboardChatMessage
}

export const MISSING_SCOPE_MESSAGE =
  'Slack account is connected for reading, but missing write permission (chat:write). Reconnect with write access.'

const cleanName = (v: string): string => v.replace(/^[#@]+/, '').toLowerCase()

/** Real workspace id for this source; aliases (teams-home / default / empty) fall back to the card's team. */
function effectiveWorkspaceIdOf(params: DirectDispatchParams): string | undefined {
  const { project, browserSource, workspace } = params
  const isAlias =
    browserSource?.platform === 'slack' &&
    (browserSource.workspaceId === 'teams-home' ||
      !browserSource.workspaceId ||
      browserSource.workspaceId === 'default')
  if (isAlias) return project.teamId?.startsWith('T') ? project.teamId : project.teamName || 'slack-workspace'
  return (
    browserSource?.workspaceId ||
    (project.teamId?.startsWith('T') ? project.teamId : undefined) ||
    workspace.teamId
  )
}

/** Persist the sent message locally (so the next sync dedupes it) and build the chat reply. */
async function recordSent(
  params: DirectDispatchParams,
  profileId: string,
  workspaceId: string,
  ts?: string
): Promise<DashboardSendMessageResult> {
  const { project, monitor, text, source, deltaStore, toChatMessage, workspace } = params
  const nowTs = ts || `${(Date.now() / 1000).toFixed(6)}`
  const msg = { ts: nowTs, user: project.selfUserId || 'me', text }
  await deltaStore.appendMessages({
    profileId: workspace.profileId ?? profileId,
    teamId: workspaceId,
    channelId: monitor.channelId,
    channelName: monitor.channelName,
    source,
    messages: [msg]
  })
  const channel = { channelId: monitor.channelId, channelName: monitor.channelName }
  return { ok: true, message: toChatMessage(project, channel, msg, null, source) }
}

interface DirectApiOutcome {
  result?: DashboardSendMessageResult
  error?: string
}

/** Zero-DOM path: session cookies -> chat.postMessage. Returns a result, or the reason it failed. */
async function tryDirectApi(
  params: DirectDispatchParams,
  profileId: string,
  workspaceId: string
): Promise<DirectApiOutcome> {
  const { project, browserSource, monitor, text, log } = params
  try {
    const { sessionTokenExtractor } = await import('../slack-reader/session-token-extractor')
    const { partitionForCard, partitionForProfile } = await import('../profiles/session-partition')
    const { SlackApiClient } = await import('./slack-api-client')

    // Same cache key as sync, so both share (and refresh) the same credentials.
    const cacheKey = `slack:${project.id}:${browserSource?.workspaceId || workspaceId}`
    const views = params.getViews?.() ?? []
    const options = {
      partitions: [partitionForCard(project.id, 'slack'), partitionForProfile(profileId, 'slack')]
    }
    const creds = await sessionTokenExtractor.extractSlackSessionTokens(views, cacheKey, options)
    if (!creds) return { error: 'no Slack session credentials found for this workspace' }

    let client = new SlackApiClient(creds)
    let channelId = monitor.channelId
    if (!isSlackChannelId(channelId)) {
      // chat.postMessage needs the C… id; the card may only know the channel NAME.
      const wanted = cleanName(monitor.channelName || channelId)
      const found = (await client.listWorkspaceChannels()).find((c) => cleanName(c.name) === wanted)
      if (!found) {
        return {
          result: {
            ok: false,
            code: 'channel_not_found',
            error: `Could not resolve #${wanted} to a Slack channel id in this workspace (Direct API). Open the channel once so it can be discovered, then try again.`
          }
        }
      }
      channelId = found.id
    }

    let res = await client.postChannelMessage(channelId, text)
    if (!res.ok && res.error === 'invalid_auth') {
      // stale cookie/token: refresh once from the live view / partition and retry
      const fresh = await sessionTokenExtractor.refreshSlackSessionTokens(views, cacheKey, options)
      if (fresh) {
        client = new SlackApiClient(fresh)
        res = await client.postChannelMessage(channelId, text)
      }
    }
    if (res.ok) return { result: await recordSent(params, profileId, workspaceId, res.ts) }
    return { error: res.error ?? 'unknown_error' }
  } catch (err) {
    log?.(`[direct-dispatch] Direct API post failed: ${String(err)}`)
    return { error: String(err) }
  }
}

/**
 * Posts through the Direct API (Zero-DOM) and falls back to a headless WebContentsView. When both
 * fail, the Direct API's real error is kept in the result (it used to be dropped).
 */
export async function postViaDirectApiOrBrowser(
  params: DirectDispatchParams
): Promise<DashboardSendMessageResult> {
  const { project, browserSource, monitor, text } = params
  const profileId = browserSource?.profileId || project.profileId
  const workspaceId = effectiveWorkspaceIdOf(params)
  if (!profileId || !workspaceId) return { ok: false, code: 'missing_scope', error: MISSING_SCOPE_MESSAGE }

  const direct = await tryDirectApi(params, profileId, workspaceId)
  if (direct.result) return direct.result
  const why = direct.error ?? 'not attempted'

  // The browser fallback opens /client/<workspace>/<channel>: it needs a real id, not a name.
  if (!isSlackChannelId(monitor.channelId)) {
    return {
      ok: false,
      code: 'channel_not_found',
      error: `Could not post to #${cleanName(monitor.channelName || monitor.channelId)}: Direct API: ${why}. The browser fallback needs the Slack channel id, which is not known yet.`
    }
  }

  try {
    const { SlackReaderView } = await import('../slack-reader/slack-reader-view')
    const reader = new SlackReaderView({ profileId, workspaceId, projectId: project.id })
    const ok = await reader.postChannelMessage(monitor.channelId, text)
    reader.destroy()
    if (ok) return await recordSent(params, profileId, workspaceId)
    return {
      ok: false,
      code: 'browser_error',
      error: `Could not post via the Direct API (${why}) or the browser session.`
    }
  } catch (err) {
    return {
      ok: false,
      code: 'browser_error',
      error: `Could not post via the Direct API (${why}); browser session error: ${err instanceof Error ? err.message : String(err)}`
    }
  }
}
