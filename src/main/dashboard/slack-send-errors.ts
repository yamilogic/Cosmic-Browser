import type { DashboardSendErrorCode } from '../../shared/dashboard-contract'

export const MISSING_SCOPE_MESSAGE =
  "This Slack token is missing the chat:write scope, so Cosmic cannot post replies. Add chat:write to the Slack app's User Token Scopes (OAuth & Permissions), reinstall or reconnect the workspace, then try again."

export const NOT_CONNECTED_MESSAGE =
  'No Slack token is available for this workspace. Reconnect the workspace or add a manual token.'

/** Real Slack conversation ids: C (channel), G (private/group), D (DM) + uppercase alphanumerics. */
export function isSlackChannelId(id: string): boolean {
  return /^[CGD][A-Z0-9]{8,}$/.test(id)
}

export interface SlackSendFailure {
  code: DashboardSendErrorCode
  error: string
  missingScope?: string
}

const AUTH_ERRORS = new Set(['invalid_auth', 'not_authed', 'token_revoked'])

/**
 * Turns Slack's error code (and the error of the Direct API / browser fallback, when one ran)
 * into a user-facing result. The REAL Slack code is always kept in the text so the user can
 * tell "wrong workspace token" from "not a member" from "bad session", instead of one generic line.
 */
export function describeSlackSendFailure(input: {
  channelName: string
  slackError?: string
  fallbackError?: string
}): SlackSendFailure {
  const { channelName, slackError, fallbackError } = input
  const tail = fallbackError ? ` Direct API / browser fallback also failed: ${fallbackError}` : ''

  if (slackError === 'missing_scope') {
    return { code: 'missing_scope', missingScope: 'chat:write', error: MISSING_SCOPE_MESSAGE }
  }
  if (slackError === 'not_in_channel') {
    return {
      code: 'channel_not_found',
      error: `Your Slack account is not a member of #${channelName} (Slack said: not_in_channel). Join or invite it to the channel, then try again.${tail}`
    }
  }
  if (slackError === 'channel_not_found') {
    return {
      code: 'channel_not_found',
      error: `Slack could not find #${channelName} with the token it used (Slack said: channel_not_found). The token may belong to a different workspace than this channel, or the channel is private or archived.${tail}`
    }
  }
  if (slackError && AUTH_ERRORS.has(slackError)) {
    return {
      code: 'not_connected',
      error: `${NOT_CONNECTED_MESSAGE} (Slack said: ${slackError}).${tail}`
    }
  }
  if (slackError) {
    return { code: 'slack_error', error: `Slack rejected the message: ${slackError}.${tail}` }
  }
  return { code: 'unknown', error: `Could not send the message to Slack.${tail}` }
}
