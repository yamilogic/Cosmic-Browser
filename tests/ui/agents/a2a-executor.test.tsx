// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { executeA2ATask } from '../../../src/renderer/src/components/dashboard/chat/a2a-execution-runner'
import { runProjectChatAndWait } from '../../../src/renderer/src/components/dashboard/chat/await-chat-run'
import type { A2ATaskEvent } from '../../../src/renderer/src/lib/a2a-bus'

/**
 * F7: the executor runs the command for REAL and reports the real outcome to the parent.
 *   send    posts the exact text         ai-ans  generates, POSTS, and fails if the post fails
 *   ask     answers in chat only: nothing is posted anywhere
 */
const source = { id: 's1', platform: 'slack' } as never
const channel = { id: 'C2', name: 'agentworkprojecttesting' } as never
const target = { source, channel }
const task = (command: A2ATaskEvent['command'], text = 'hiiii'): A2ATaskEvent => ({
  taskId: 't1', fromAgent: 'xomni', toAgent: 'slack', projectId: 'p1', platform: 'slack',
  channel: 'agentworkprojecttesting', command, text, persona: 'professional', createdAt: new Date().toISOString()
})

let doneHandler: ((e: unknown) => void) | undefined
let errorHandler: ((e: unknown) => void) | undefined
const api = {
  dashboard: {
    sendMessage: vi.fn(),
    recordChatMessage: vi.fn().mockResolvedValue({ ok: true }),
    projectChat: vi.fn(),
    onProjectChatDone: vi.fn((cb: (e: unknown) => void) => { doneHandler = cb; return () => undefined }),
    onProjectChatError: vi.fn((cb: (e: unknown) => void) => { errorHandler = cb; return () => undefined })
  },
  logs: { logAction: vi.fn().mockResolvedValue(undefined) }
}

/** projectChat starts a run; the run finishes with the given outcome right away. */
function finishRunWith(outcome: { done?: Record<string, unknown>; error?: string }): void {
  api.dashboard.projectChat.mockImplementation(async () => {
    queueMicrotask(() => {
      if (outcome.error) errorHandler?.({ projectId: 'p1', runId: 'r1', code: 'INTERNAL', error: outcome.error, retryable: false })
      else doneHandler?.({ projectId: 'p1', runId: 'r1', sources: [], stopped: false, ...outcome.done })
    })
    return { ok: true, runId: 'r1' }
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  ;(window as unknown as { api: unknown }).api = api
})

describe('executeA2ATask', () => {
  it('send: posts the exact text to the resolved channel and reports delivery', async () => {
    api.dashboard.sendMessage.mockResolvedValue({ ok: true })
    const r = await executeA2ATask({ task: task('send'), projectId: 'p1', target })
    expect(api.dashboard.sendMessage).toHaveBeenCalledWith({ projectId: 'p1', channelId: 'C2', text: 'hiiii', isAgent: true })
    expect(r.ok).toBe(true)
    expect(r.summary).toContain('Delivered')
  })

  it('send: a failed post is reported as failed with the real reason', async () => {
    api.dashboard.sendMessage.mockResolvedValue({ ok: false, error: 'Slack said: channel_not_found' })
    const r = await executeA2ATask({ task: task('send'), projectId: 'p1', target })
    expect(r.ok).toBe(false)
    expect(r.summary).toContain('channel_not_found')
  })

  it('ai-ans: waits for the run, returns the generated answer, ok only when the post succeeded', async () => {
    finishRunWith({ done: { content: 'Naruto, Bleach, One Piece', actionOk: true } })
    const r = await executeA2ATask({ task: task('ai-ans', 'tell me 3 anime'), projectId: 'p1', target })
    expect(api.dashboard.projectChat).toHaveBeenCalledWith(
      expect.objectContaining({ channelId: 'C2', sourceId: 's1', message: expect.stringContaining('/ai-ans #agentworkprojecttesting [professional] : tell me 3 anime') })
    )
    expect(r.ok).toBe(true)
    expect(r.detail).toBe('Naruto, Bleach, One Piece') // the answer travels back to the parent
  })

  it('ai-ans: the answer was generated but the POST failed -> failed (not "done")', async () => {
    finishRunWith({ done: { content: 'Write permission required', actionOk: false } })
    const r = await executeA2ATask({ task: task('ai-ans'), projectId: 'p1', target })
    expect(r.ok).toBe(false)
  })

  it('ai-ans: an errored run is a failure carrying the error', async () => {
    finishRunWith({ error: 'AI key missing' })
    const r = await executeA2ATask({ task: task('ai-ans'), projectId: 'p1', target })
    expect(r.ok).toBe(false)
    expect(r.detail).toContain('AI key missing')
  })

  it('ask: answers in chat only and NEVER posts', async () => {
    finishRunWith({ done: { content: 'The status is green.' } })
    const r = await executeA2ATask({ task: task('ask', 'status?'), projectId: 'p1', target })
    expect(api.dashboard.sendMessage).not.toHaveBeenCalled()
    expect(api.dashboard.projectChat).toHaveBeenCalledWith(expect.objectContaining({ message: '/ask : status?' }))
    expect(r.ok).toBe(true)
    expect(r.summary).toContain('nothing was posted')
    expect(r.detail).toBe('The status is green.')
  })

  it('no resolvable channel: fails with the explanation and does not post', async () => {
    const r = await executeA2ATask({ task: task('send'), projectId: 'p1', target: { error: 'I could not find #x in your slack channels.' } })
    expect(r.ok).toBe(false)
    expect(r.summary).toContain('could not find #x')
    expect(api.dashboard.sendMessage).not.toHaveBeenCalled()
  })

  it('records the received and result cards in the CHILD channel file and logs the delegation', async () => {
    api.dashboard.sendMessage.mockResolvedValue({ ok: true })
    await executeA2ATask({ task: task('send'), projectId: 'p1', target })
    const calls = api.dashboard.recordChatMessage.mock.calls.map((c) => c[0])
    expect(calls).toHaveLength(2)
    expect(calls.every((c) => c.channelId === 'C2' && c.sourceId === 's1')).toBe(true)
    expect(calls[0].message.a2aReceived.taskId).toBe('t1')
    expect(calls[1].message.a2aResult.ok).toBe(true)
    expect(api.logs.logAction).toHaveBeenCalledWith('a2a', 'info', expect.stringContaining('A2A send'), expect.objectContaining({ projectId: 'p1' }))
  })
})

describe('runProjectChatAndWait', () => {
  it('does not report success when the run only STARTED: it waits for done', async () => {
    let finish: (() => void) | undefined
    api.dashboard.projectChat.mockImplementation(async () => {
      finish = () => doneHandler?.({ projectId: 'p1', runId: 'r9', content: 'late answer', sources: [], stopped: false })
      return { ok: true, runId: 'r9' }
    })
    let settled = false
    const p = runProjectChatAndWait({ projectId: 'p1', message: 'x' }).then((o) => { settled = true; return o })
    await Promise.resolve(); await Promise.resolve()
    expect(settled).toBe(false)
    finish?.()
    expect((await p).content).toBe('late answer')
  })

  it('a start failure is returned as an error; a timeout is an error too', async () => {
    api.dashboard.projectChat.mockResolvedValueOnce({ ok: false, code: 'AI_KEY_MISSING', error: 'Add an AI key.' })
    expect(await runProjectChatAndWait({ projectId: 'p1', message: 'x' })).toMatchObject({ ok: false, error: 'Add an AI key.' })
    api.dashboard.projectChat.mockResolvedValueOnce({ ok: true, runId: 'slow' })
    expect(await runProjectChatAndWait({ projectId: 'p1', message: 'x' }, 20)).toMatchObject({ ok: false, error: expect.stringContaining('did not finish') })
  })
})
