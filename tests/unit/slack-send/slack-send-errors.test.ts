import { describe, expect, it } from 'vitest'
import {
  MISSING_SCOPE_MESSAGE,
  NOT_CONNECTED_MESSAGE,
  describeSlackSendFailure,
  isSlackChannelId
} from '../../../src/main/dashboard/slack-send-errors'

/** F1: the user must see Slack's REAL error, and the fallback's error must not be dropped. */
describe('describeSlackSendFailure', () => {
  it('channel_not_found keeps the real Slack code and explains the likely wrong-workspace token', () => {
    const r = describeSlackSendFailure({ channelName: 'agentworkprojecttesting', slackError: 'channel_not_found' })
    expect(r.code).toBe('channel_not_found')
    expect(r.error).toContain('#agentworkprojecttesting')
    expect(r.error).toContain('channel_not_found')
    expect(r.error.toLowerCase()).toContain('different workspace')
  })

  it('not_in_channel is a DIFFERENT message from channel_not_found (membership, not existence)', () => {
    const notIn = describeSlackSendFailure({ channelName: 'general', slackError: 'not_in_channel' })
    const notFound = describeSlackSendFailure({ channelName: 'general', slackError: 'channel_not_found' })
    expect(notIn.error).toContain('not_in_channel')
    expect(notIn.error.toLowerCase()).toContain('not a member')
    expect(notIn.error).not.toBe(notFound.error)
  })

  it('includes the fallback (Direct API / browser) error instead of dropping it', () => {
    const r = describeSlackSendFailure({
      channelName: 'general',
      slackError: 'channel_not_found',
      fallbackError: 'Direct API: invalid_auth'
    })
    expect(r.error).toContain('channel_not_found')
    expect(r.error).toContain('Direct API: invalid_auth')
  })

  it('maps missing_scope and auth errors to their dedicated messages and codes', () => {
    expect(describeSlackSendFailure({ channelName: 'g', slackError: 'missing_scope' })).toMatchObject({
      code: 'missing_scope',
      missingScope: 'chat:write',
      error: MISSING_SCOPE_MESSAGE
    })
    for (const e of ['invalid_auth', 'not_authed', 'token_revoked']) {
      const r = describeSlackSendFailure({ channelName: 'g', slackError: e })
      expect(r.code).toBe('not_connected')
      expect(r.error).toContain(NOT_CONNECTED_MESSAGE)
      expect(r.error).toContain(e)
    }
  })

  it('unknown Slack codes are shown verbatim; no code at all gives a generic message', () => {
    expect(describeSlackSendFailure({ channelName: 'g', slackError: 'is_archived' })).toMatchObject({
      code: 'slack_error',
      error: expect.stringContaining('is_archived')
    })
    expect(describeSlackSendFailure({ channelName: 'g' })).toMatchObject({
      code: 'unknown',
      error: expect.stringContaining('Could not send')
    })
  })
})

describe('isSlackChannelId', () => {
  it('accepts real Slack ids (C/G/D + uppercase alphanumerics) and rejects names', () => {
    for (const id of ['C08ABC1234', 'G0123456789', 'D01ABCDEFGH']) expect(isSlackChannelId(id)).toBe(true)
    for (const name of ['agentworkprojecttesting', 'general', '#general', 'C_SLACK', 'c08abc1234', '']) {
      expect(isSlackChannelId(name)).toBe(false)
    }
  })
})
