import { beforeEach, describe, expect, it, vi } from 'vitest'
import { postViaDirectApiOrBrowser } from '../../../src/main/dashboard/direct-dispatch-helper'
import type { DashboardProject, ProjectSource } from '../../../src/shared/dashboard-contract'

/**
 * F2: the Direct API / browser dispatch helper must (a) keep Slack's real error, (b) probe the LIVE
 * view for credentials, (c) turn a channel NAME into its C… id before posting, (d) refresh stale
 * credentials once on invalid_auth, (e) use the same cache key as sync (source workspace id).
 */
const mocks = vi.hoisted(() => ({
  extract: vi.fn(),
  refresh: vi.fn(),
  post: vi.fn(),
  list: vi.fn(),
  readerPost: vi.fn(),
  clientCtor: vi.fn()
}))

vi.mock('../../../src/main/slack-reader/session-token-extractor', () => ({
  sessionTokenExtractor: { extractSlackSessionTokens: mocks.extract, refreshSlackSessionTokens: mocks.refresh }
}))
vi.mock('../../../src/main/profiles/session-partition', () => ({
  partitionForCard: (id: string, app: string) => `persist:card-${id}-${app}`,
  partitionForProfile: (id: string, app: string) => `persist:profile-${id}-${app}`
}))
vi.mock('../../../src/main/dashboard/slack-api-client', () => ({
  SlackApiClient: class {
    constructor(creds: unknown) {
      mocks.clientCtor(creds)
    }
    postChannelMessage = mocks.post
    listWorkspaceChannels = mocks.list
  }
}))
vi.mock('../../../src/main/slack-reader/slack-reader-view', () => ({
  SlackReaderView: class {
    postChannelMessage = mocks.readerPost
    destroy(): void {}
  }
}))

const project = { id: 'p1', profileId: 'pf1', teamId: 'T1', teamName: 'AgentWork', selfUserId: 'U1' } as unknown as DashboardProject
const browserSource = { id: 's1', platform: 'slack', profileId: 'pf1', workspaceId: 'T1', role: 'client' } as unknown as ProjectSource
const deltaStore = { appendMessages: vi.fn().mockResolvedValue(undefined) }
const toChatMessage = vi.fn((_p, ch, msg) => ({ ...ch, ...msg }))

function run(over: Record<string, unknown> = {}, channelId = 'C08ABC1234'): ReturnType<typeof postViaDirectApiOrBrowser> {
  return postViaDirectApiOrBrowser({
    project,
    browserSource,
    monitor: { channelId, channelName: 'agentworkprojecttesting' },
    text: 'hiiii',
    source: 'client',
    workspace: { profileId: 'pf1', teamId: 'T1' },
    deltaStore: deltaStore as never,
    toChatMessage: toChatMessage as never,
    ...over
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.extract.mockResolvedValue({ token: 'xoxc-a', cookie: 'xoxd-a' })
  mocks.refresh.mockResolvedValue(null)
  mocks.post.mockResolvedValue({ ok: true, ts: '1730000000.000100' })
  mocks.list.mockResolvedValue([])
  mocks.readerPost.mockResolvedValue(false)
})

describe('postViaDirectApiOrBrowser (F2)', () => {
  it('posts with the Direct API and returns the message when it works', async () => {
    const r = await run()
    expect(r.ok).toBe(true)
    expect(mocks.post).toHaveBeenCalledWith('C08ABC1234', 'hiiii')
  })

  it('keeps the REAL Slack error when the Direct API fails and the browser fallback fails too', async () => {
    mocks.post.mockResolvedValue({ ok: false, error: 'channel_not_found' })
    const r = await run()
    expect(r.ok).toBe(false)
    expect(r.error).toContain('channel_not_found')
  })

  it('says so when no session credentials are found at all', async () => {
    mocks.extract.mockResolvedValue(null)
    const r = await run()
    expect(r.ok).toBe(false)
    expect(r.error?.toLowerCase()).toContain('no slack session credentials')
  })

  it('probes the LIVE views first and uses sync\'s cache key (source workspace id)', async () => {
    const view = { webContents: {} }
    await run({ getViews: () => [view, null] })
    const [views, cacheKey, options] = mocks.extract.mock.calls[0]
    expect(views).toContain(view)
    expect(cacheKey).toBe('slack:p1:T1')
    expect(options.partitions).toEqual(['persist:card-p1-slack', 'persist:profile-pf1-slack'])
  })

  it('resolves a channel NAME to its C… id before posting', async () => {
    mocks.list.mockResolvedValue([{ id: 'C08ABC1234', name: 'agentworkprojecttesting', kind: 'public' }])
    const r = await run({}, 'agentworkprojecttesting')
    expect(r.ok).toBe(true)
    expect(mocks.post).toHaveBeenCalledWith('C08ABC1234', 'hiiii')
  })

  it('fails clearly (and never posts to a name) when the name cannot be resolved', async () => {
    mocks.list.mockResolvedValue([{ id: 'C0OTHER000', name: 'general', kind: 'public' }])
    const r = await run({}, 'agentworkprojecttesting')
    expect(r.ok).toBe(false)
    expect(r.code).toBe('channel_not_found')
    expect(r.error).toContain('agentworkprojecttesting')
    expect(mocks.post).not.toHaveBeenCalled()
  })

  it('refreshes stale credentials once on invalid_auth and retries', async () => {
    mocks.post
      .mockResolvedValueOnce({ ok: false, error: 'invalid_auth' })
      .mockResolvedValueOnce({ ok: true, ts: '1730000000.000200' })
    mocks.refresh.mockResolvedValue({ token: 'xoxc-b', cookie: 'xoxd-b' })
    const r = await run()
    expect(mocks.refresh).toHaveBeenCalledTimes(1)
    expect(mocks.post).toHaveBeenCalledTimes(2)
    expect(r.ok).toBe(true)
  })

  it('does not fall back to the browser view with a channel name', async () => {
    mocks.extract.mockResolvedValue(null)
    await run({}, 'agentworkprojecttesting')
    // the DOM fallback needs a real id; with only a name it must not be attempted blindly
    expect(mocks.readerPost).not.toHaveBeenCalledWith('agentworkprojecttesting', expect.anything())
  })
})
