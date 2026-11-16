import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardChatService } from '../../../src/main/dashboard/chat-service'
import { DashboardDeltaStore } from '../../../src/main/dashboard/delta-store'
import { MonitorStore } from '../../../src/main/dashboard/monitor-store'
import type { DashboardProject, ProjectSource } from '../../../src/shared/dashboard-contract'

/**
 * F1/F2/F3 integration through the real DashboardChatService.sendMessage:
 *  F1 the real Slack error + the fallback error reach the user;
 *  F2 the token comes from the OWNING source's workspace, never the project's other workspace;
 *  F3 a stale disabled duplicate of the channel cannot block a live, write-enabled source.
 */
const fakeVault = {
  encrypt: (p: string) => Buffer.from(p).toString('base64'),
  decrypt: (b: string) => Buffer.from(b, 'base64').toString('utf8')
}
const CHANNEL = 'agentworkprojecttesting'
const CID = 'C08ABC1234'
const now = (): string => new Date().toISOString()

function slackSource(over: Partial<ProjectSource> & { id: string }): ProjectSource {
  return {
    kind: 'browser',
    platform: 'slack',
    profileId: 'pf1',
    workspaceId: 'T1',
    workspaceName: 'AgentWork',
    role: 'client',
    enabled: true,
    backfillDays: 7,
    channels: [{ id: CID, name: CHANNEL, enabled: true, agentRead: true, agentWrite: true, autoReply: true }],
    createdAt: now(),
    updatedAt: now(),
    ...over
  } as ProjectSource
}

const okMessage = {
  ok: true,
  message: { id: 'm1', channelId: CID, channelName: CHANNEL, ts: '1730000000.000100', text: 'hiiii', atIso: now(), source: 'client', author: 'You' }
}

describe('DashboardChatService.sendMessage — Slack (F1/F2/F3)', () => {
  let dir: string
  let monitorStore: MonitorStore
  let deltaStore: DashboardDeltaStore
  let logged: string[] = []

  beforeEach(async () => {
    logged = []
    dir = await mkdtemp(join(tmpdir(), 'slack-send-'))
    monitorStore = new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault: fakeVault })
    deltaStore = new DashboardDeltaStore({ rootDir: join(dir, 'dashboard') })
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await rm(dir, { recursive: true, force: true })
  })

  async function makeProject(sources: ProjectSource[], over: Partial<DashboardProject> = {}): Promise<DashboardProject> {
    return monitorStore.upsertProject({
      project: {
        id: '',
        name: 'AgentWork project',
        clientName: 'Client',
        profileId: 'pf1',
        teamId: 'T1',
        appId: 'slack',
        tokenSource: 'oauth',
        monitors: [],
        sources,
        ...over
      } as DashboardProject
    })
  }

  async function spyHelper(result: unknown): Promise<ReturnType<typeof vi.fn>> {
    const mod = await import('../../../src/main/dashboard/direct-dispatch-helper')
    const fn = vi.fn().mockResolvedValue(result)
    vi.spyOn(mod, 'postViaDirectApiOrBrowser').mockImplementation(fn)
    return fn
  }

  function service(opts: { tryGet: (p: string, t: string) => Promise<string | null>; postMessage: ReturnType<typeof vi.fn> }): DashboardChatService {
    return new DashboardChatService({
      monitorStore,
      deltaStore,
      oauthTokenProvider: { tryGet: opts.tryGet },
      pollerFactory: () =>
        ({
          authTest: vi.fn().mockResolvedValue({ userId: 'U1', scopes: ['chat:write'] }),
          usersList: vi.fn().mockResolvedValue(new Map<string, string>()),
          postMessage: opts.postMessage
        }) as never,
      getAppSettings: async () => ({}) as never,
      log: (m: string) => logged.push(m)
    })
  }

  it('F1: channel_not_found from the token path AND the fallback error are both reported', async () => {
    const p = await makeProject([slackSource({ id: 's1' })])
    const helper = await spyHelper({ ok: false, code: 'browser_error', error: 'Direct API: invalid_auth' })
    const postMessage = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { slackError: 'channel_not_found' }))
    const res = await service({ tryGet: async () => 'tok', postMessage }).sendMessage({
      projectId: p.id,
      channelId: CHANNEL,
      text: 'hiiii',
      isAgent: true
    })
    expect(helper).toHaveBeenCalledTimes(1)
    expect(res.ok).toBe(false)
    expect(res.code).toBe('channel_not_found')
    expect(res.error).toContain('channel_not_found')
    expect(res.error).toContain('Direct API: invalid_auth')
  })

  it('F2: uses the token of the OWNING source workspace (T2), not the project workspace (T1)', async () => {
    const p = await makeProject([slackSource({ id: 's2', profileId: 'pf9', workspaceId: 'T2' })])
    const postMessage = vi.fn().mockResolvedValue({ ts: '1730000000.000200' })
    const tryGet = vi.fn(async (profileId: string, teamId: string) =>
      profileId === 'pf9' && teamId === 'T2' ? 'tokT2' : profileId === 'pf1' && teamId === 'T1' ? 'tokT1' : null
    )
    const res = await service({ tryGet, postMessage }).sendMessage({
      projectId: p.id,
      channelId: CHANNEL,
      text: 'hiiii',
      isAgent: true
    })
    expect(res.ok, JSON.stringify(res) + ' LOG:' + logged.join(' | ')).toBe(true)
    expect(postMessage).toHaveBeenCalledTimes(1)
    expect(postMessage.mock.calls[0][0]).toMatchObject({ token: 'tokT2' })
  })

  it('F2: never falls back to the project\'s other-workspace token; uses the browser/Direct API path instead', async () => {
    const p = await makeProject([slackSource({ id: 's2', profileId: 'pf9', workspaceId: 'T2' })])
    const helper = await spyHelper(okMessage)
    const postMessage = vi.fn()
    // only the PROJECT workspace (pf1/T1) has a token; the owning source (pf9/T2) has none
    const tryGet = async (profileId: string, teamId: string): Promise<string | null> =>
      profileId === 'pf1' && teamId === 'T1' ? 'tokT1' : null
    const res = await service({ tryGet, postMessage }).sendMessage({
      projectId: p.id,
      channelId: CHANNEL,
      text: 'hiiii',
      isAgent: true
    })
    expect(postMessage).not.toHaveBeenCalled()
    expect(helper).toHaveBeenCalledTimes(1)
    expect(res.ok).toBe(true)
  })

  it('F3 REGRESSION: a stale disabled duplicate of the channel (flags off) does not block the live source', async () => {
    const stale = slackSource({
      id: 'stale',
      enabled: false,
      channels: [{ id: CHANNEL, name: CHANNEL, enabled: true, agentWrite: false, autoReply: false }]
    })
    const live = slackSource({ id: 'live' })
    const p = await makeProject([stale, live])
    const postMessage = vi.fn().mockResolvedValue({ ts: '1730000000.000300' })
    const res = await service({ tryGet: async () => 'tok', postMessage }).sendMessage({
      projectId: p.id,
      channelId: CHANNEL,
      text: 'hiiii',
      isAgent: true
    })
    expect(res.code).not.toBe('permission_denied')
    expect(res.ok, JSON.stringify(res) + ' LOG:' + logged.join(' | ')).toBe(true)
  })

  it('F3: still denies an agent send when the owning entry has neither agentWrite nor autoReply', async () => {
    const p = await makeProject([
      slackSource({ id: 's1', channels: [{ id: CID, name: CHANNEL, enabled: true, agentWrite: false, autoReply: false }] })
    ])
    const res = await service({ tryGet: async () => 'tok', postMessage: vi.fn() }).sendMessage({
      projectId: p.id,
      channelId: CHANNEL,
      text: 'hiiii',
      isAgent: true
    })
    expect(res.ok).toBe(false)
    expect(res.code).toBe('permission_denied')
  })
})
