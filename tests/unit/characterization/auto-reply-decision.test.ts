import { describe, expect, it } from 'vitest'
import { shouldAutoReplyToMessage } from '../../../src/main/dashboard/agent-channel-resolver'
import type {
  DashboardProject,
  ProjectSourceChannel
} from '../../../src/shared/dashboard-contract'

/**
 * T02 characterization of the auto-reply DECISION (shouldAutoReplyToMessage). Cases tagged
 * BUG-T1 / BUG-T4 / BUG-T5 pin current behaviour that T39 changes on purpose
 * (see .scratch/refactor-plan/05-bug-log.md).
 */
function projectWith(channel: Partial<ProjectSourceChannel>): DashboardProject {
  return {
    id: 'proj-1',
    name: 'Client',
    clientName: 'Client',
    createdAt: '2026-01-01T00:00:00Z',
    profileId: 'prof-1',
    teamId: 'T1',
    appId: 'slack',
    tokenSource: 'manual',
    monitors: [],
    sources: [
      {
        id: 'src-1',
        kind: 'browser',
        platform: 'slack',
        workspaceId: 'T1',
        workspaceName: 'Workspace',
        role: 'client',
        enabled: true,
        backfillDays: 7,
        channels: [
          {
            id: 'C1',
            name: 'general',
            enabled: true,
            agentRead: true,
            agentWrite: false,
            autoReply: false,
            ...channel
          } as ProjectSourceChannel
        ]
      }
    ]
  } as unknown as DashboardProject
}

const incoming = (text: string): { text: string; userName: string } => ({ text, userName: 'Client' })

describe('shouldAutoReplyToMessage (current behaviour)', () => {
  it('never replies to our own message', () => {
    const p = projectWith({ autoReplyPolicy: 'all' })
    expect(shouldAutoReplyToMessage(p, { text: 'hi', isMine: true }, 'C1').shouldReply).toBe(false)
  })

  it('never replies to its own auto-reply template (anti-loop guard)', () => {
    const p = projectWith({ autoReplyPolicy: 'all' })
    const r = shouldAutoReplyToMessage(p, incoming('Thanks for reaching out, we are reviewing this'), 'C1')
    expect(r.shouldReply).toBe(false)
  })

  it('policy=disabled never replies; unknown channel never replies', () => {
    expect(shouldAutoReplyToMessage(projectWith({ autoReplyPolicy: 'disabled' }), incoming('hello?'), 'C1').shouldReply).toBe(false)
    expect(shouldAutoReplyToMessage(projectWith({ autoReplyPolicy: 'all' }), incoming('hello?'), 'C-unknown').shouldReply).toBe(false)
  })

  it('policy=all replies to any inbound message', () => {
    const r = shouldAutoReplyToMessage(projectWith({ autoReplyPolicy: 'all' }), incoming('fyi'), 'C1')
    expect(r).toMatchObject({ shouldReply: true, reason: 'all' })
  })

  it('policy=needs_reply replies only to questions', () => {
    const p = projectWith({ autoReplyPolicy: 'needs_reply' })
    expect(shouldAutoReplyToMessage(p, incoming('Can you send the status update?'), 'C1').shouldReply).toBe(true)
    expect(shouldAutoReplyToMessage(p, incoming('thanks!'), 'C1').shouldReply).toBe(false)
  })

  it('legacy autoReply=true without a policy behaves as mention_dm (DM or mention only)', () => {
    const channel = projectWith({ autoReply: true })
    expect(shouldAutoReplyToMessage(channel, incoming('anything'), 'C1').shouldReply).toBe(false)
    const dm = projectWith({ autoReply: true, name: '@client', kind: 'dm' } as Partial<ProjectSourceChannel>)
    expect(shouldAutoReplyToMessage(dm, incoming('anything'), 'C1')).toMatchObject({ shouldReply: true, reason: 'dm' })
  })

  it('BUG-T1: policy=draft_only returns shouldReply=true (callers then POST instead of drafting)', () => {
    const r = shouldAutoReplyToMessage(projectWith({ autoReplyPolicy: 'draft_only' }), incoming('hello'), 'C1')
    expect(r).toMatchObject({ shouldReply: true, reason: 'draft_only' })
  })

  it('BUG-T4: the decision ignores agentWrite and enabled (a reply is decided even when writes are not allowed)', () => {
    const p = projectWith({ autoReplyPolicy: 'all', agentWrite: false, enabled: false })
    expect(shouldAutoReplyToMessage(p, incoming('ping'), 'C1').shouldReply).toBe(true)
  })

  it("BUG-T5: default selfNames is hard-coded to 'Ashutosh' / 'You' / 'me'", () => {
    const p = projectWith({ autoReplyPolicy: 'mention_dm' })
    expect(shouldAutoReplyToMessage(p, incoming('hey Ashutosh, quick one'), 'C1')).toMatchObject({
      shouldReply: true,
      reason: 'mention'
    })
    // an unrelated name is not a mention unless the caller passes selfNames explicitly
    expect(shouldAutoReplyToMessage(p, incoming('hey Priya, quick one'), 'C1').shouldReply).toBe(false)
    expect(shouldAutoReplyToMessage(p, incoming('hey Priya, quick one'), 'C1', ['Priya']).shouldReply).toBe(true)
  })
})
