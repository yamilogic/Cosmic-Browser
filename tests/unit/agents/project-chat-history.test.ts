import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ProjectChatService } from '../../../src/main/dashboard/project-chat-service'
import type {
  DashboardProject,
  DashboardProjectChatMessage
} from '../../../src/shared/dashboard-contract'

/**
 * F4: chat history must never lose messages. Before: appendMessage was load -> push -> save with no
 * lock (concurrent cards overwrote each other), A2A cards were fire-and-forget, a status update
 * duplicated instead of replacing, and a new channel file inherited another file's history.
 */
const project = { id: 'p1', name: 'Acme', clientName: 'Acme', profileId: 'pf1', teamId: 'T1', appId: 'slack', tokenSource: 'oauth', monitors: [], createdAt: '2026-01-01T00:00:00.000Z' } as unknown as DashboardProject

function service(rootDir: string): ProjectChatService {
  return new ProjectChatService({
    rootDir,
    monitorStore: { listProjects: async () => [project] },
    configService: { resolveSettings: async () => ({}) as never },
    insightEngine: { existingInsight: async () => null },
    retriever: { retrieve: async () => ({ recent: [], matches: [] }) }
  } as never)
}

const msg = (content: string, extra: Partial<DashboardProjectChatMessage> = {}): DashboardProjectChatMessage => ({
  role: 'user',
  content,
  atIso: new Date().toISOString(),
  ...extra
})

describe('ProjectChatService history (F4)', () => {
  let dir: string
  let svc: ProjectChatService

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'chat-history-'))
    svc = service(dir)
  })
  afterEach(async () => rm(dir, { recursive: true, force: true }))

  it('10 concurrent recordMessage calls persist all 10 (no lost writes)', async () => {
    await Promise.all(Array.from({ length: 10 }, (_, i) => svc.recordMessage('p1', msg(`m${i}`), 'C1', 's1')))
    const history = await svc.loadHistory('p1', 'C1', 's1')
    expect(history.map((m) => m.content).sort()).toEqual(Array.from({ length: 10 }, (_, i) => `m${i}`).sort())
  })

  it('an A2A card with the same kind + taskId REPLACES the earlier one (status update, no duplicate)', async () => {
    const task = { taskId: 't1', command: 'send', status: 'pending' }
    await svc.recordMessage('p1', msg('', { role: 'assistant', a2aTask: task }), 'C1', 's1')
    await svc.recordMessage('p1', msg('', { role: 'assistant', a2aTask: { ...task, status: 'running' } }), 'C1', 's1')
    await svc.recordMessage('p1', msg('', { role: 'assistant', a2aResult: { taskId: 't1', ok: true, summary: 'done' } }), 'C1', 's1')
    const history = await svc.loadHistory('p1', 'C1', 's1')
    expect(history).toHaveLength(2) // one task card (latest status) + one result card
    expect(history.find((m) => m.a2aTask)?.a2aTask.status).toBe('running')
    expect(history.find((m) => m.a2aResult)?.a2aResult.summary).toBe('done')
  })

  it('plain messages are never merged, even with equal text', async () => {
    await svc.recordMessage('p1', msg('hi'), 'C1', 's1')
    await svc.recordMessage('p1', msg('hi'), 'C1', 's1')
    expect(await svc.loadHistory('p1', 'C1', 's1')).toHaveLength(2)
  })

  it('a new channel file does NOT inherit the source-level history (no cross-channel leak)', async () => {
    await svc.recordMessage('p1', msg('source-level note'), undefined, 's1')
    await svc.recordMessage('p1', msg('only for C2'), 'C2', 's1')
    // C2's file must contain ONLY what was recorded for C2 (appending used to copy the source file)
    expect((await svc.loadHistory('p1', 'C2', 's1')).map((m) => m.content)).toEqual(['only for C2'])
    expect((await svc.loadHistory('p1', undefined, 's1')).map((m) => m.content)).toEqual(['source-level note'])
  })

  it('persists the order of messages recorded one after another', async () => {
    for (const c of ['a', 'b', 'c']) await svc.recordMessage('p1', msg(c), 'C1', 's1')
    expect((await svc.loadHistory('p1', 'C1', 's1')).map((m) => m.content)).toEqual(['a', 'b', 'c'])
  })
})
