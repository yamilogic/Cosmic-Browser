import { describe, expect, it } from 'vitest'
import { parseDelegation } from '../../../src/renderer/src/components/dashboard/chat/parse-delegation'
import { resolveChildChannel } from '../../../src/renderer/src/components/dashboard/chat/resolve-child-channel'
import {
  emitA2ATask,
  isAgentOnline,
  registerAgentOnline,
  subscribeA2ATasks,
  type A2ATaskEvent
} from '../../../src/renderer/src/lib/a2a-bus'
import type { ProjectSource } from '../../../src/shared/dashboard-contract'

describe('parseDelegation (F6)', () => {
  it('a message without @slack/@teams/@whatsapp is NOT a delegation (the parent answers it)', () => {
    expect(parseDelegation('tell me 10 anime names')).toBeNull()
    expect(parseDelegation('what did #general say? ask the team')).toBeNull()
    expect(parseDelegation('ping @slackbot please')).toBeNull()
  })
  it('@slack #channel /send : text', () => {
    expect(parseDelegation('@slack #agentworkprojecttesting /send : hiiii')).toEqual({
      targetAgent: 'slack', channel: 'agentworkprojecttesting', command: 'send', persona: 'professional', payload: 'hiiii'
    })
  })
  it('/ai-ans with a persona', () => {
    expect(parseDelegation('@slack #agentworkprojecttesting /ai-ans [friendly] : tell me 10 anime names')).toMatchObject({
      command: 'ai-ans', persona: 'friendly', payload: 'tell me 10 anime names'
    })
  })
  it('/ask', () => {
    expect(parseDelegation('@teams #design /ask : what is the status?')).toMatchObject({ targetAgent: 'teams', command: 'ask', channel: 'design' })
  })
  it('a missing colon gives an empty payload (the caller explains how to write it)', () => {
    expect(parseDelegation('@whatsapp #john /send')?.payload).toBe('')
  })
  it('the word "ask" alone is not /ask', () => {
    expect(parseDelegation('@slack #general I want to ask : x')?.command).toBe('send')
  })
})

describe('resolveChildChannel (F2/F6: no channels[0] guess)', () => {
  const src = (id: string, channels: Array<{ id: string; name: string }>, extra: Partial<ProjectSource> = {}): ProjectSource =>
    ({ id, platform: 'slack', enabled: true, channels, ...extra }) as unknown as ProjectSource
  const sources = [src('s1', [{ id: 'C1', name: 'general' }, { id: 'C2', name: 'agentworkprojecttesting' }])]

  it('explicit channel by name or id', () => {
    expect(resolveChildChannel(sources, 'slack', 'agentworkprojecttesting').channel?.id).toBe('C2')
    expect(resolveChildChannel(sources, 'slack', '#General').channel?.id).toBe('C1')
    expect(resolveChildChannel(sources, 'slack', 'C2').channel?.name).toBe('agentworkprojecttesting')
  })
  it('an unknown channel is an ERROR listing the available ones, never channels[0]', () => {
    const r = resolveChildChannel(sources, 'slack', 'nope')
    expect(r.channel).toBeUndefined()
    expect(r.error).toContain('#nope')
    expect(r.error).toContain('#general')
  })
  it('no explicit channel: the child chat scope is used; otherwise an error', () => {
    expect(resolveChildChannel(sources, 'slack', undefined, { activeChannelId: 'C2' }).channel?.id).toBe('C2')
    const r = resolveChildChannel(sources, 'slack')
    expect(r.channel).toBeUndefined()
    expect(r.error).toContain('@slack #channel')
  })
  it('no source of that platform is an error; disabled sources are ignored; preferSourceId wins', () => {
    expect(resolveChildChannel(sources, 'teams', 'x').error).toContain('teams')
    expect(resolveChildChannel([src('off', [{ id: 'C9', name: 'x' }], { enabled: false })], 'slack', 'x').channel).toBeUndefined()
    const two = [src('a', [{ id: 'C1', name: 'dup' }]), src('b', [{ id: 'C7', name: 'dup' }])]
    expect(resolveChildChannel(two, 'slack', 'dup', { preferSourceId: 'b' }).channel?.id).toBe('C7')
  })
})

describe('a2a bus project scoping (F6)', () => {
  const task = (projectId: string): A2ATaskEvent => ({
    taskId: 't-' + projectId, fromAgent: 'xomni', toAgent: 'slack', projectId, platform: 'slack', command: 'send', createdAt: new Date().toISOString()
  })
  it('a scoped child only receives tasks of its own project; unscoped listeners still see all', () => {
    const a: string[] = []
    const b: string[] = []
    const all: string[] = []
    const offA = subscribeA2ATasks('slack', (t) => a.push(t.taskId), 'pA')
    const offB = subscribeA2ATasks('slack', (t) => b.push(t.taskId), 'pB')
    const offAll = subscribeA2ATasks('slack', (t) => all.push(t.taskId))
    emitA2ATask(task('pA'))
    emitA2ATask(task('pB'))
    expect(a).toEqual(['t-pA'])
    expect(b).toEqual(['t-pB'])
    expect(all).toEqual(['t-pA', 't-pB'])
    offA(); offB(); offAll()
  })
  it('online presence is per project', () => {
    const off = registerAgentOnline('slack', 'pA')
    expect(isAgentOnline('slack', 'pA')).toBe(true)
    expect(isAgentOnline('slack', 'pB')).toBe(false)
    off()
    expect(isAgentOnline('slack', 'pA')).toBe(false)
  })
})
