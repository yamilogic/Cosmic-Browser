// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { delegateToChild } from '../../../src/renderer/src/components/dashboard/chat/delegate-to-child'
import { parseDelegation } from '../../../src/renderer/src/components/dashboard/chat/parse-delegation'
import { useA2AAgentBus } from '../../../src/renderer/src/components/dashboard/chat/use-a2a-agent-bus'
import { emitA2AResult, emitA2ATask, type A2ATaskEvent } from '../../../src/renderer/src/lib/a2a-bus'

/**
 * F4-renderer / F6: the parent persists EVERYTHING it shows (so a history reload never removes it),
 * and a child chat shows a task only for its own project and channel.
 */
const sources = [
  { id: 's1', platform: 'slack', enabled: true, channels: [{ id: 'C1', name: 'general' }, { id: 'C2', name: 'agentworkprojecttesting' }] }
] as never

const record = vi.fn().mockResolvedValue({ ok: true })
const sendMessage = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  ;(window as unknown as { api: unknown }).api = {
    dashboard: { recordChatMessage: record, sendMessage, projectChat: vi.fn(), onProjectChatDone: vi.fn(() => () => undefined), onProjectChatError: vi.fn(() => () => undefined) },
    logs: { logAction: vi.fn().mockResolvedValue(undefined) }
  }
})

describe('delegateToChild (parent)', () => {
  it('persists the user turn, the task card (pending then done) and the result card, all in the PARENT file', async () => {
    sendMessage.mockResolvedValue({ ok: true })
    const text = '@slack #agentworkprojecttesting /send : hiiii'
    const local: Array<{ id: string }> = []
    const result = await delegateToChild({ text, delegation: parseDelegation(text)!, projectId: 'p1', sources, upsertLocal: (m) => local.push(m) })

    expect(result?.ok).toBe(true)
    const persisted = record.mock.calls.map((c) => c[0]).filter((c) => !c.channelId) // parent file = no channel
    expect(persisted[0].message).toMatchObject({ role: 'user', content: text }) // the user's turn is saved first
    const cards = persisted.map((c) => c.message)
    expect(cards.some((m) => m.a2aTask?.status === 'pending')).toBe(true)
    expect(cards.some((m) => m.a2aTask?.status === 'done')).toBe(true)
    expect(cards.some((m) => m.a2aResult?.ok === true)).toBe(true)
    // the local view uses stable ids, so a status update replaces the card instead of duplicating it
    expect(local.filter((m) => m.id.startsWith('a2a-dispatch-')).length).toBe(2)
    expect(new Set(local.filter((m) => m.id.startsWith('a2a-dispatch-')).map((m) => m.id)).size).toBe(1)
  })

  it('the SAME task card key is reused for pending -> done (upsert by task id on disk)', async () => {
    sendMessage.mockResolvedValue({ ok: true })
    const text = '@slack #general /send : x'
    await delegateToChild({ text, delegation: parseDelegation(text)!, projectId: 'p1', sources, upsertLocal: () => undefined })
    const ids = record.mock.calls.map((c) => c[0].message.a2aTask?.taskId).filter(Boolean)
    expect(new Set(ids).size).toBe(1)
  })

  it('an unknown channel is reported to the user, nothing is posted, and the explanation is persisted', async () => {
    const text = '@slack #nope /send : x'
    const result = await delegateToChild({ text, delegation: parseDelegation(text)!, projectId: 'p1', sources, upsertLocal: () => undefined })
    expect(result?.ok).toBe(false)
    expect(result?.summary).toContain('#nope')
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('a delegation without text after the colon asks for it and runs nothing', async () => {
    const text = '@slack #general /send'
    const local: Array<{ content: string }> = []
    const result = await delegateToChild({ text, delegation: parseDelegation(text)!, projectId: 'p1', sources, upsertLocal: (m) => local.push(m as never) })
    expect(result).toBeNull()
    expect(sendMessage).not.toHaveBeenCalled()
    expect(local[0].content).toContain('after a colon')
  })
})

describe('useA2AAgentBus (child chat shows tasks for its own project + channel only)', () => {
  const task = (over: Partial<A2ATaskEvent> = {}): A2ATaskEvent => ({
    taskId: 't1', fromAgent: 'xomni', toAgent: 'slack', projectId: 'p1', platform: 'slack', channel: 'agentworkprojecttesting',
    channelId: 'C2', command: 'send', text: 'hi', createdAt: new Date().toISOString(), ...over
  })

  function mount(activeChannelId: string | null, projectId = 'p1'): { messages: () => Array<{ id: string }> } {
    let messages: Array<{ id: string }> = []
    const setMessages = ((u: unknown) => { messages = typeof u === 'function' ? (u as (p: unknown[]) => Array<{ id: string }>)(messages) : (u as Array<{ id: string }>) }) as never
    renderHook(() => useA2AAgentBus({
      mode: 'social', socialSource: (sources as unknown as Array<{ id: string }>)[0] as never, activeChannelId, projectId, platformName: 'Slack',
      setMessages, stickRef: { current: true }, scrollToBottom: () => undefined
    }))
    return { messages: () => messages }
  }

  it('shows the received card and then the result card for a task that targets its channel', () => {
    const child = mount('C2')
    act(() => emitA2ATask(task()))
    expect(child.messages().map((m) => m.id)).toEqual(['a2a-rec-t1'])
    act(() => emitA2AResult({ taskId: 't1', fromAgent: 'slack', toAgent: 'xomni', ok: true, summary: 'done', completedAt: new Date().toISOString() }))
    expect(child.messages().map((m) => m.id)).toEqual(['a2a-rec-t1', 'a2a-res-t1'])
  })

  it('ignores a task for ANOTHER channel of the same project', () => {
    const child = mount('C1')
    act(() => emitA2ATask(task()))
    expect(child.messages()).toEqual([])
  })

  it('ignores a task of ANOTHER project (the bus is project-scoped)', () => {
    const child = mount('C2', 'p-other')
    act(() => emitA2ATask(task({ projectId: 'p1' })))
    expect(child.messages()).toEqual([])
  })

  it('does NOT execute anything (display only): no message is sent by the child hook', () => {
    mount('C2')
    act(() => emitA2ATask(task()))
    expect(sendMessage).not.toHaveBeenCalled()
  })
})
