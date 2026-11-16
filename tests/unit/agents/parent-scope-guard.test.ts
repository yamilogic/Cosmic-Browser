import { describe, expect, it, vi } from 'vitest'
import { detectAgentAction } from '../../../src/main/dashboard/agent-action-detector'
import { parentPostingGuard } from '../../../src/main/dashboard/chat-action-guard'
import { ProjectChatService } from '../../../src/main/dashboard/project-chat-service'
import type { DashboardProject } from '../../../src/shared/dashboard-contract'

/**
 * F5: a plain message to the PARENT (Xomni, no channel/source scope) must be answered by the parent
 * only. It can never post to Slack/Teams/WhatsApp; posting goes through an explicit delegation to a
 * child agent (@slack #channel /send : text). Inside a child channel chat nothing changes.
 */
const project = {
  id: 'p1', name: 'Acme', clientName: 'Acme', profileId: 'pf1', teamId: 'T1', appId: 'slack', tokenSource: 'oauth', monitors: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  sources: [{ id: 's1', kind: 'browser', platform: 'slack', workspaceId: 'T1', workspaceName: 'AW', role: 'client', enabled: true, backfillDays: 7,
    channels: [{ id: 'C08ABC1234', name: 'agentworkprojecttesting', enabled: true, agentWrite: true, autoReply: true }] }]
} as unknown as DashboardProject

describe('parentPostingGuard', () => {
  const send = { type: 'send_slack', text: 'hi' } as const
  const ai = { type: 'generate_ai_reply', text: 'q' } as const
  const read = { type: 'read_channel' } as const

  it('blocks posting actions in the parent scope (no channel, no source)', () => {
    expect(parentPostingGuard(send, undefined, undefined)).not.toBeNull()
    expect(parentPostingGuard(ai, undefined, undefined)).not.toBeNull()
  })
  it('guidance tells the user how to delegate', () => {
    expect(parentPostingGuard(send, undefined, undefined)).toContain('@slack #channel /send')
  })
  it('never blocks child scopes or non-posting actions', () => {
    expect(parentPostingGuard(send, 'C1', 's1')).toBeNull()
    expect(parentPostingGuard(send, undefined, 's1')).toBeNull()
    expect(parentPostingGuard(read, undefined, undefined)).toBeNull()
    expect(parentPostingGuard(null, undefined, undefined)).toBeNull()
  })
})

describe('detector: bare "ask" is not /ask', () => {
  it('"I want to ask: x" is NOT a private chat-only query', () => {
    expect(detectAgentAction('I want to ask: what is the status', project)?.type).not.toBe('chat_only_query')
  })
  it('"/ask : q" still is', () => {
    expect(detectAgentAction('/ask : what is the status', project, 'C08ABC1234')?.type).toBe('chat_only_query')
  })
})

describe('ProjectChatService parent scope never posts (F5)', () => {
  function service(sendMessage: ReturnType<typeof vi.fn>): ProjectChatService {
    return new ProjectChatService({
      rootDir: '/tmp/cosmic-f5-' + Math.random().toString(36).slice(2),
      monitorStore: { listProjects: async () => [project] },
      configService: { resolveSettings: async () => ({ ai: { apiKey: 'k', chatModel: 'm', model: 'm' } }) as never },
      insightEngine: { existingInsight: async () => null },
      retriever: { retrieve: async () => ({ recent: [], matches: [] }) },
      chatService: { sendMessage } as never,
      providerFactory: () => ({ async *streamChat() { yield 'ok' } })
    } as never)
  }

  async function run(svc: ProjectChatService, message: string, channelId?: string, sourceId?: string): Promise<string> {
    let content = ''
    await new Promise<void>((resolve) => {
      void svc.start({ projectId: 'p1', message, channelId, sourceId }, {
        chunk: () => undefined,
        done: (e) => { content = e.content; resolve() },
        error: () => resolve()
      })
    })
    return content
  }

  it('parent: "#agentworkprojecttesting /send : hi" does NOT post and explains how to delegate', async () => {
    const sendMessage = vi.fn().mockResolvedValue({ ok: true })
    const reply = await run(service(sendMessage), '#agentworkprojecttesting /send : hi')
    expect(sendMessage).not.toHaveBeenCalled()
    expect(reply).toContain('@slack #channel /send')
  })

  it('child scope: the same text still posts to the channel', async () => {
    const sendMessage = vi.fn().mockResolvedValue({ ok: true, message: { ts: '1.0' } })
    await run(service(sendMessage), '/send : hi', 'C08ABC1234', 's1')
    expect(sendMessage).toHaveBeenCalledTimes(1)
  })
})
