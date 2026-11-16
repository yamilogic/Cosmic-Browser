import type {
  DashboardChatMessage,
  DashboardProject,
  DashboardSendMessageResult,
  DashboardSource,
  ProjectSource
} from '../../shared/dashboard-contract'
import type { DashboardDeltaStore } from './delta-store'

export interface DirectDispatchParams {
  project: DashboardProject
  browserSource: ProjectSource
  monitor: { channelId: string; channelName: string }
  text: string
  source: DashboardSource
  workspace: { profileId?: string; teamId?: string }
  deltaStore: DashboardDeltaStore
  log?: (msg: string) => void
  toChatMessage: (
    project: DashboardProject,
    channel: { channelId: string; channelName: string },
    msg: { ts: string; user?: string; text: string },
    context: any,
    source: DashboardSource
  ) => DashboardChatMessage
}

export const MISSING_SCOPE_MESSAGE =
  'Slack account is connected for reading, but missing write permission (chat:write). Reconnect with write access.'

/**
 * Handles message dispatch through Direct API (Zero-DOM) or headless browser view fallback.
 * Prioritizes Zero-DOM session extraction and falls back to WebContentsView.
 */
export async function postViaDirectApiOrBrowser(
  params: DirectDispatchParams
): Promise<DashboardSendMessageResult> {
  const { project, browserSource, monitor, text, source, workspace, deltaStore, log, toChatMessage } =
    params

  const profileId = browserSource?.profileId || project.profileId
  const effectiveWorkspaceId =
    browserSource?.platform === 'slack' &&
    (browserSource.workspaceId === 'teams-home' ||
      !browserSource.workspaceId ||
      browserSource.workspaceId === 'default')
      ? project.teamId?.startsWith('T')
        ? project.teamId
        : project.teamName || 'slack-workspace'
      : browserSource?.workspaceId ||
        (project.teamId?.startsWith('T') ? project.teamId : undefined) ||
        workspace.teamId

  if (!profileId || !effectiveWorkspaceId) {
    return { ok: false, code: 'missing_scope', error: MISSING_SCOPE_MESSAGE }
  }

  try {
    // 1. Fast path: Zero-DOM Direct API posting using session cookies
    const cacheKey = `slack:${project.id}:${effectiveWorkspaceId}`
    try {
      const { sessionTokenExtractor } = await import('../slack-reader/session-token-extractor')
      const { partitionForCard, partitionForProfile } = await import(
        '../profiles/session-partition'
      )
      const { SlackApiClient } = await import('./slack-api-client')

      const partitions = [
        partitionForCard(project.id, 'slack'),
        partitionForProfile(profileId, 'slack')
      ]
      const creds = await sessionTokenExtractor.extractSlackSessionTokens([], cacheKey, {
        partitions
      })
      if (creds) {
        const client = new SlackApiClient(creds)
        const res = await client.postChannelMessage(monitor.channelId, text)
        if (res.ok) {
          const nowTs = res.ts || `${(Date.now() / 1000).toFixed(6)}`
          await deltaStore.appendMessages({
            profileId: workspace.profileId,
            teamId: effectiveWorkspaceId || workspace.teamId,
            channelId: monitor.channelId,
            channelName: monitor.channelName,
            source,
            messages: [{ ts: nowTs, user: project.selfUserId || 'me', text }]
          })

          return {
            ok: true,
            message: toChatMessage(
              project,
              { channelId: monitor.channelId, channelName: monitor.channelName },
              { ts: nowTs, user: project.selfUserId || 'me', text },
              null,
              source
            )
          }
        }
      }
    } catch (err) {
      log?.(`[direct-dispatch] Direct API post failed: ${String(err)}, falling back to SlackReaderView`)
    }

    // 2. Fallback: Headless WebContentsView
    const { SlackReaderView } = await import('../slack-reader/slack-reader-view')
    const reader = new SlackReaderView({
      profileId,
      workspaceId: effectiveWorkspaceId,
      projectId: project.id
    })
    const ok = await reader.postChannelMessage(monitor.channelId, text)
    reader.destroy()
    if (!ok) {
      return {
        ok: false,
        code: 'browser_error',
        error: 'Failed to post message via browser session.'
      }
    }

    const nowTs = `${(Date.now() / 1000).toFixed(6)}`
    await deltaStore.appendMessages({
      profileId: workspace.profileId,
      teamId: effectiveWorkspaceId || workspace.teamId,
      channelId: monitor.channelId,
      channelName: monitor.channelName,
      source,
      messages: [{ ts: nowTs, user: project.selfUserId || 'me', text }]
    })

    return {
      ok: true,
      message: toChatMessage(
        project,
        { channelId: monitor.channelId, channelName: monitor.channelName },
        { ts: nowTs, user: project.selfUserId || 'me', text },
        null,
        source
      )
    }
  } catch (err) {
    return {
      ok: false,
      code: 'browser_error',
      error: err instanceof Error ? err.message : String(err)
    }
  }
}

