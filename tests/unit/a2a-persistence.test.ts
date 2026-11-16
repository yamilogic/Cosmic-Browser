/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { mkdir, rm } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import { ProjectChatService } from '../../src/main/dashboard/project-chat-service'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

describe('A2A Task & Result Persistence in ProjectChatService', () => {
  let tempDir: string
  let service: ProjectChatService
  const testProject: DashboardProject = {
    id: 'proj-a2a-test',
    name: 'A2A Test Project',
    clientName: 'Test Client',
    profileId: 'prof-test',
    teamId: 'team-test',
    appId: 'slack',
    tokenSource: 'manual',
    monitors: [],
    sources: [],
    createdAt: new Date().toISOString()
  }

  const mockMonitorStore: any = {
    listProjects: async () => [testProject]
  }
  const mockConfigService: any = {
    resolveSettings: async () => ({ ai: { apiKey: 'test-key', chatModel: 'test-model' } })
  }
  const mockProviderFactory: any = () => ({
    streamChat: async function* () {
      yield 'Mock response'
    }
  })

  beforeEach(async () => {
    tempDir = join(
      tmpdir(),
      `cosmic-a2a-test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    )
    await mkdir(tempDir, { recursive: true })
    service = new ProjectChatService({
      rootDir: tempDir,
      monitorStore: mockMonitorStore,
      configService: mockConfigService,
      insightEngine: {} as any,
      retriever: {} as any,
      providerFactory: mockProviderFactory
    })
  })

  afterEach(async () => {
    try {
      await rm(tempDir, { recursive: true, force: true })
    } catch {
      // ignore cleanup
    }
  })

  it('persists A2A task dispatch card and reloads it without dropping a2aTask', async () => {
    const taskPayload = {
      taskId: 'task-12345',
      fromAgent: 'xomni' as const,
      toAgent: 'slack' as const,
      projectId: testProject.id,
      platform: 'slack',
      channel: 'agentworkprojecttesting',
      command: 'ai-ans' as const,
      text: 'give me 10 anime names',
      createdAt: new Date().toISOString()
    }

    const recordRes = await service.recordMessage(testProject.id, {
      role: 'assistant',
      content: '',
      atIso: taskPayload.createdAt,
      a2aTask: taskPayload
    })
    expect(recordRes.ok).toBe(true)

    // Verify it saved to disk
    const history = await service.loadHistory(testProject.id)
    expect(history.length).toBe(1)
    expect(history[0].role).toBe('assistant')
    expect(history[0].a2aTask).toEqual(taskPayload)
  })

  it('persists A2A task result card and reloads it without dropping a2aResult', async () => {
    const resultPayload = {
      taskId: 'task-12345',
      fromAgent: 'slack' as const,
      toAgent: 'xomni' as const,
      ok: true,
      summary: 'Generated 10 anime names and posted to #agentworkprojecttesting',
      completedAt: new Date().toISOString()
    }

    const recordRes = await service.recordMessage(
      testProject.id,
      {
        role: 'assistant',
        content: '',
        atIso: resultPayload.completedAt,
        a2aResult: resultPayload
      },
      'C_ACTIVE'
    )
    expect(recordRes.ok).toBe(true)

    const history = await service.loadHistory(testProject.id, 'C_ACTIVE')
    expect(history.length).toBe(1)
    expect(history[0].a2aResult).toEqual(resultPayload)
  })

  it('persists user outbound turns and failure status without dropping them', async () => {
    const userTurn = {
      role: 'user' as const,
      content: 'hiiii how are you ??',
      atIso: new Date().toISOString()
    }

    const failureTurn = {
      role: 'assistant' as const,
      content: '⚠️ Message Dispatch Failed:\n#agentworkprojecttesting: Slack could not post to #agentworkprojecttesting.',
      atIso: new Date().toISOString(),
      failed: true
    }

    await service.recordMessage(testProject.id, userTurn, 'C0CF72BSYKT', 'src-1')
    await service.recordMessage(testProject.id, failureTurn, 'C0CF72BSYKT', 'src-1')

    const history = await service.loadHistory(testProject.id, 'C0CF72BSYKT', 'src-1')
    expect(history.length).toBe(2)
    expect(history[0].role).toBe('user')
    expect(history[0].content).toBe('hiiii how are you ??')
    expect(history[1].role).toBe('assistant')
    expect(history[1].failed).toBe(true)
    expect(history[1].content).toContain('⚠️ Message Dispatch Failed')
  })
})
