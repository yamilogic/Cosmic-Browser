import { describe, expect, it } from 'vitest'
import {
  canAgentWrite,
  checkAgentWrite,
  findOwningEntry
} from '../../../src/main/dashboard/channel-permissions'
import type {
  DashboardProject,
  ProjectSource,
  ProjectSourceChannel
} from '../../../src/shared/dashboard-contract'

/**
 * F3: ONE place decides whether an agent may write to a channel, and it checks the entry of the
 * OWNING source, not "the first match in any source" (which may be a stale or disabled duplicate).
 */
const ch = (over: Partial<ProjectSourceChannel>): ProjectSourceChannel =>
  ({ id: 'C08ABC1234', name: 'agentworkprojecttesting', enabled: true, ...over }) as ProjectSourceChannel

const src = (id: string, enabled: boolean, channels: ProjectSourceChannel[]): ProjectSource =>
  ({
    id,
    kind: 'browser',
    platform: 'slack',
    workspaceId: 'T1',
    workspaceName: 'AgentWork',
    role: 'client',
    enabled,
    backfillDays: 7,
    channels
  }) as unknown as ProjectSource

const project = (sources: ProjectSource[]): DashboardProject =>
  ({ id: 'p1', name: 'P', sources, monitors: [] }) as unknown as DashboardProject

describe('canAgentWrite', () => {
  it('allows agentWrite or autoReply, denies neither (current rule; single place to change)', () => {
    expect(canAgentWrite(ch({ agentWrite: true }))).toBe(true)
    expect(canAgentWrite(ch({ autoReply: true }))).toBe(true)
    expect(canAgentWrite(ch({ agentWrite: false, autoReply: false }))).toBe(false)
    expect(canAgentWrite(undefined)).toBe(false)
  })
})

describe('findOwningEntry', () => {
  it('matches by id, by name, and ignores # / @ prefixes and case', () => {
    const p = project([src('a', true, [ch({})])])
    expect(findOwningEntry(p, 'C08ABC1234')?.channel.id).toBe('C08ABC1234')
    expect(findOwningEntry(p, '#AgentWorkProjectTesting')?.channel.name).toBe('agentworkprojecttesting')
    expect(findOwningEntry(p, 'nope')).toBeNull()
  })

  it('prefers an ENABLED source over a disabled duplicate listed first', () => {
    const stale = src('stale', false, [ch({ agentWrite: false })])
    const live = src('live', true, [ch({ agentWrite: true })])
    expect(findOwningEntry(project([stale, live]), 'agentworkprojecttesting')?.source.id).toBe('live')
  })

  it('honours a preferred source id when several enabled sources have the channel', () => {
    const a = src('a', true, [ch({ agentWrite: false })])
    const b = src('b', true, [ch({ agentWrite: true })])
    expect(findOwningEntry(project([a, b]), 'agentworkprojecttesting', 'b')?.source.id).toBe('b')
    expect(findOwningEntry(project([a, b]), 'agentworkprojecttesting')?.source.id).toBe('a')
  })
})

describe('checkAgentWrite', () => {
  it('REGRESSION: user granted write, but a stale disabled duplicate listed first no longer blocks it', () => {
    const stale = src('stale', false, [ch({ id: 'agentworkprojecttesting', agentWrite: false, autoReply: false })])
    const live = src('live', true, [ch({ agentWrite: true, autoReply: true })])
    const r = checkAgentWrite(project([stale, live]), 'agentworkprojecttesting')
    expect(r.allowed).toBe(true)
    expect(r.entry?.source.id).toBe('live')
  })

  it('denies when the owning entry has neither flag, and when the channel is unknown', () => {
    const p = project([src('a', true, [ch({ agentWrite: false, autoReply: false })])])
    expect(checkAgentWrite(p, 'agentworkprojecttesting').allowed).toBe(false)
    expect(checkAgentWrite(p, 'unknown-channel').allowed).toBe(false)
  })
})
