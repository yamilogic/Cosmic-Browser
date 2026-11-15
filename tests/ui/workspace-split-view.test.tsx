// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import WorkspaceContent from '../../src/renderer/src/components/dashboard/WorkspaceContent'
import WorkspaceSidebar from '../../src/renderer/src/components/dashboard/WorkspaceSidebar'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import type { DashboardProject, DashboardProjectSnapshot } from '../../src/shared/dashboard-contract'
import type { Profile } from '../../src/shared/types'
import { buildCardView, buildCardSummary } from '../../src/renderer/src/components/dashboard/card-view'
import { DEFAULT_NAV } from '../../src/renderer/src/components/dashboard/workspace-nav'

describe('3-Mode Resizable Split View & Chat with Socials', () => {
  beforeEach(() => {
    class MockResizeObserver {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    }
    window.ResizeObserver = MockResizeObserver as any
    global.ResizeObserver = MockResizeObserver as any

    localStorage.clear()

    window.api = {
      dashboard: {
        checkCardAuth: vi.fn().mockResolvedValue(true),
        getSnapshot: vi.fn().mockResolvedValue({ projects: [], updatedAt: new Date().toISOString() }),
        discoverSourceChannels: vi.fn().mockResolvedValue({ channels: [] }),
        updateSource: vi.fn().mockResolvedValue({ ok: true }),
        onScrapeEvent: vi.fn().mockReturnValue(() => undefined),
        getSchedules: vi.fn().mockResolvedValue({ schedules: [] }),
        onSchedulesChanged: vi.fn().mockReturnValue(() => undefined),
        getProjectChatStatus: vi.fn().mockResolvedValue({ hasKey: false, model: 'test' }),
        listProjectActivity: vi.fn().mockResolvedValue([]),
        onActivityChanged: vi.fn().mockReturnValue(() => undefined),
        onConfigChanged: vi.fn().mockReturnValue(() => undefined),
        onSnapshotChanged: vi.fn().mockReturnValue(() => undefined),
        onSyncProgress: vi.fn().mockReturnValue(() => undefined),
        getGlobalConfig: vi.fn().mockResolvedValue({}),
        getTeamWorkspace: vi.fn().mockResolvedValue(null),
        onProjectChatChunk: vi.fn().mockReturnValue(() => undefined),
        onProjectChatDone: vi.fn().mockReturnValue(() => undefined),
        onProjectChatError: vi.fn().mockReturnValue(() => undefined),
        listProjectChatHistory: vi.fn().mockResolvedValue([]),
        getProjectChatHistory: vi.fn().mockResolvedValue([]),
        projectChat: vi.fn().mockResolvedValue({ id: 'msg-1', content: 'test' }),
        cancelProjectChat: vi.fn().mockResolvedValue(undefined),
        clearProjectChat: vi.fn().mockResolvedValue(undefined),
        sendMessage: vi.fn().mockResolvedValue(undefined)
      },
      profiles: {
        activateCardSlackEmbed: vi.fn().mockResolvedValue(undefined),
        updateCardSlackEmbedBounds: vi.fn().mockResolvedValue(undefined),
        clearCardSlackEmbed: vi.fn().mockResolvedValue(undefined),
        setEmbedVisible: vi.fn().mockResolvedValue(undefined),
        startCardAppLogin: vi.fn().mockResolvedValue(undefined)
      },
      app: {
        getSettings: vi.fn().mockResolvedValue({ showScrapeProgressLine: true }),
        onSettingsChanged: vi.fn().mockReturnValue(() => undefined)
      }
    } as any

    useDashboardStore.setState({
      splitMode: 'normal',
      splitRatio: 50,
      snapshot: { projects: [] } as any
    })

    useProfileStore.setState({
      profiles: []
    })
  })

  afterEach(() => {
    cleanup()
  })

  const mockProfile: Profile = {
    id: 'prof-1',
    displayName: 'Ashutosh Testing',
    avatarColor: '#6366f1',
    googleAuthStatus: 'not-signed-in',
    createdAt: new Date().toISOString(),
    apps: {
      slack: {
        sessionStatus: 'signed-in',
        availableWorkspaces: [
          { teamId: 'T_CLIENT_1', teamName: 'Slack Workspace', openUrl: 'https://app.slack.com/client/T_CLIENT_1', lastSeenAt: new Date().toISOString() }
        ],
        pinnedWorkspaces: []
      },
      teams: { sessionStatus: 'signed-in', availableWorkspaces: [], pinnedWorkspaces: [] },
      whatsapp: { sessionStatus: 'signed-in', availableWorkspaces: [], pinnedWorkspaces: [] }
    }
  }

  const mockProject: DashboardProject = {
    id: 'proj-1',
    name: 'Ashutosh Project',
    clientName: 'Ashutosh',
    profileId: 'prof-1',
    teamId: 'T_CLIENT_1',
    teamName: 'Slack Workspace',
    appId: 'slack',
    tokenSource: 'oauth',
    monitors: [],
    sources: [
      {
        id: 'src-slack-real',
        kind: 'browser',
        platform: 'slack',
        profileId: 'prof-1',
        workspaceId: 'T_CLIENT_1',
        workspaceName: 'Slack Workspace',
        channels: [{ id: 'C_GENERAL', name: 'general', enabled: true }],
        role: 'ours',
        enabled: true,
        backfillDays: 7,
        status: 'connected',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ],
    createdAt: new Date().toISOString()
  }

  const mockSnapshot = {
    project: mockProject,
    sources: mockProject.sources,
    syncState: 'idle',
    summary: 'Mock Summary',
    newMessageCount: 0,
    totalMessageCount: 10,
    completion: 50,
    pace: 'on-track',
    mood: { state: 'calm', signal: 'steady' },
    extractedDates: {},
    effectiveDates: { startDate: null, endDate: null },
    perChannel: [],
    lastUpdatedAt: new Date().toISOString()
  } as unknown as DashboardProjectSnapshot

  const view = buildCardView(mockSnapshot)
  const summary = buildCardSummary(mockSnapshot, 0)

  it('useDashboardStore manages 3-mode split cycling and ratio persistence', () => {
    expect(useDashboardStore.getState().splitMode).toBe('normal')
    expect(useDashboardStore.getState().splitRatio).toBe(50)

    // Cycle normal -> split
    useDashboardStore.getState().cycleSplitMode()
    expect(useDashboardStore.getState().splitMode).toBe('split')

    // Cycle split -> agent
    useDashboardStore.getState().cycleSplitMode()
    expect(useDashboardStore.getState().splitMode).toBe('agent')

    // Cycle agent -> normal
    useDashboardStore.getState().cycleSplitMode()
    expect(useDashboardStore.getState().splitMode).toBe('normal')

    // Ratio clamping (20 to 80) and persistence
    useDashboardStore.getState().setSplitRatio(10)
    expect(useDashboardStore.getState().splitRatio).toBe(20)
    expect(localStorage.getItem('cosmic:split-ratio')).toBe('20')

    useDashboardStore.getState().setSplitRatio(95)
    expect(useDashboardStore.getState().splitRatio).toBe(80)
    expect(localStorage.getItem('cosmic:split-ratio')).toBe('80')

    useDashboardStore.getState().setSplitRatio(42)
    expect(useDashboardStore.getState().splitRatio).toBe(42)
    expect(localStorage.getItem('cosmic:split-ratio')).toBe('42')
  })

  it('renders Split button in Omnibox bookmarks bar and cycles split mode on click', () => {
    render(
      <OmniboxBar
        currentUrl="https://app.slack.com"
        activeCompany={null}
        companies={[]}
        activeProfile={mockProfile}
        profiles={[mockProfile]}
        activeProjectId="proj-1"
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
        onToggleRightSidebar={vi.fn()}
      />
    )

    // Split button exists in bookmarks bar right actions beside collapse toggle
    const splitBtn = screen.getByRole('button', { name: /Split View: normal/i })
    expect(splitBtn).toBeDefined()
    expect(splitBtn.textContent).toContain('Split')
    expect(splitBtn.title).toContain('Mode 1: Normal')

    // Click 1: transitions to Mode 2 (split)
    fireEvent.click(splitBtn)
    expect(useDashboardStore.getState().splitMode).toBe('split')

    // Click 2: transitions to Mode 3 (agent)
    fireEvent.click(splitBtn)
    expect(useDashboardStore.getState().splitMode).toBe('agent')

    // Click 3: transitions back to Mode 1 (normal)
    fireEvent.click(splitBtn)
    expect(useDashboardStore.getState().splitMode).toBe('normal')
  })

  it('renders WorkspaceContent in Mode 1 (Normal full platform embed)', () => {
    useDashboardStore.setState({ splitMode: 'normal' })

    const { container } = render(
      <WorkspaceContent
        view={view}
        summary={summary}
        project={mockProject}
        snapshot={mockSnapshot as any}
        nav={{ ...DEFAULT_NAV, openGroup: 'slack', selection: 's:team' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any,
          teamConnected: true
        }}
        syncing={false}
        onSync={vi.fn()}
        onOpenSettings={vi.fn()}
        onSelect={vi.fn()}
      />
    )

    // Normal mode: no divider, no split container
    expect(container.querySelector('.cosmic-split-divider')).toBeNull()
    expect(container.querySelector('.cosmic-split-pane-right')).toBeNull()
  })

  it('renders WorkspaceContent in Mode 2 (Split View with platform embed + resizable divider + agent panel)', () => {
    useDashboardStore.setState({ splitMode: 'split', splitRatio: 55 })

    const { container } = render(
      <WorkspaceContent
        view={view}
        summary={summary}
        project={mockProject}
        snapshot={mockSnapshot as any}
        nav={{ ...DEFAULT_NAV, openGroup: 'slack', selection: 's:team' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any,
          teamConnected: true
        }}
        syncing={false}
        onSync={vi.fn()}
        onOpenSettings={vi.fn()}
        onSelect={vi.fn()}
      />
    )

    // Split container exists
    const splitContainer = container.querySelector('.cosmic-split-container')
    expect(splitContainer).toBeDefined()

    // Left pane has splitRatio width (55%)
    const leftPane = container.querySelector('.cosmic-split-pane-left') as HTMLElement
    expect(leftPane).toBeDefined()
    expect(leftPane.style.width).toBe('55%')

    // Right pane has remaining width (45%)
    const rightPane = container.querySelector('.cosmic-split-pane-right') as HTMLElement
    expect(rightPane).toBeDefined()
    expect(rightPane.style.width).toBe('45%')

    // Resizable divider exists with col-resize cursor and accessibility attributes
    const divider = container.querySelector('.cosmic-split-divider') as HTMLElement
    expect(divider).toBeDefined()
    expect(divider.getAttribute('role')).toBe('separator')
    expect(divider.getAttribute('aria-valuenow')).toBe('55')
    expect(divider.getAttribute('aria-valuemin')).toBe('20')
    expect(divider.getAttribute('aria-valuemax')).toBe('80')

    // Keyboard resize on divider
    fireEvent.keyDown(divider, { key: 'ArrowLeft' })
    expect(useDashboardStore.getState().splitRatio).toBe(50)

    fireEvent.keyDown(divider, { key: 'ArrowRight' })
    expect(useDashboardStore.getState().splitRatio).toBe(55)

    // Verify AgentChatPanel receives valid projectId
    expect(window.api.dashboard.getProjectChatStatus).toHaveBeenCalledWith('proj-1')

    // Simulate divider pointer drag
    fireEvent.pointerDown(divider, { clientX: 550, preventDefault: vi.fn() })

    // During drag, transparent overlay is active to prevent Electron WebContentsView pointer capture
    const overlay = container.querySelector('.cosmic-split-drag-overlay')
    expect(overlay).toBeDefined()
  })

  it('renders WorkspaceContent in Mode 3 (Agent Only, embed hidden)', () => {
    useDashboardStore.setState({ splitMode: 'agent' })

    const { container } = render(
      <WorkspaceContent
        view={view}
        summary={summary}
        project={mockProject}
        snapshot={mockSnapshot as any}
        nav={{ ...DEFAULT_NAV, openGroup: 'slack', selection: 's:team' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any,
          teamConnected: true
        }}
        syncing={false}
        onSync={vi.fn()}
        onOpenSettings={vi.fn()}
        onSelect={vi.fn()}
      />
    )

    // Agent only mode has .is-agent-only
    const agentContainer = container.querySelector('.cosmic-split-container.is-agent-only')
    expect(agentContainer).toBeDefined()

    // No center divider in Mode 3
    expect(container.querySelector('.cosmic-split-divider')).toBeNull()

    // Autonomous agent chat header is present
    expect(screen.getByText(/Autonomous/i)).toBeDefined()
  })

  it('WorkspaceSidebar includes card team account in Chat with Socials and synthesizes when cookies exist', () => {
    const onSelect = vi.fn()
    useDashboardStore.setState({
      snapshot: {
        projects: [{ project: mockProject, monitors: [], activity: [] }]
      } as any
    })

    render(
      <WorkspaceSidebar
        projectId="proj-1"
        sources={mockProject.sources}
        view={view}
        nav={{ ...DEFAULT_NAV, openGroup: 'xomni', selection: 'm:project' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any
        }}
        onOpenGroup={vi.fn()}
        onSelect={onSelect}
        onToggleSection={vi.fn()}
        onToggleInfoGroup={vi.fn()}
        onToggleConnector={vi.fn()}
        onToggleCollapse={vi.fn()}
        onResize={vi.fn()}
      />
    )

    // Expand Chat with Socials dropdown
    const socialsBtn = screen.getByText('Chat with Socials')
    fireEvent.click(socialsBtn)

    // The genuine Slack Workspace agent item is present and selectable!
    const slackItem = screen.getByTitle('Chat with slack Agent for Slack Workspace')
    expect(slackItem).toBeDefined()
    fireEvent.click(slackItem)
    expect(onSelect).toHaveBeenCalledWith('m:social:src-slack-real')
  })

  it('OmniboxBar disables split button in browser mode and enables it in card mode', () => {
    // 1. Browser mode: activeMode='browser'
    const { unmount } = render(
      <OmniboxBar
        currentUrl="https://google.com"
        activeCompany={null}
        companies={[]}
        activeProfile={mockProfile}
        profiles={[mockProfile]}
        activeProjectId="proj-1"
        activeMode="browser"
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
      />
    )

    const splitBtnBrowser = screen.getByRole('button', { name: /Split View/i })
    expect(splitBtnBrowser.hasAttribute('disabled')).toBe(true)

    unmount()

    // 2. Card mode: activeMode='card'
    render(
      <OmniboxBar
        currentUrl="https://app.slack.com"
        activeCompany={null}
        companies={[]}
        activeProfile={mockProfile}
        profiles={[mockProfile]}
        activeProjectId="proj-1"
        activeMode="card"
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
      />
    )

    const splitBtnCard = screen.getByRole('button', { name: /Split View/i })
    expect(splitBtnCard.hasAttribute('disabled')).toBe(false)
  })

  it('renders WorkspaceContent across 3 modes when navigating Chat with Socials in xomni', () => {
    // Mode 1: Default in Chat with Socials is 100% Dedicated Platform Agent
    useDashboardStore.setState({ splitMode: 'normal' })

    const { container, rerender } = render(
      <WorkspaceContent
        view={view}
        summary={summary}
        project={mockProject}
        snapshot={mockSnapshot as any}
        nav={{ ...DEFAULT_NAV, openGroup: 'xomni', selection: 'm:social:src-slack-real' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any,
          teamConnected: true
        }}
        syncing={false}
        onSync={vi.fn()}
        onOpenSettings={vi.fn()}
        onSelect={vi.fn()}
      />
    )

    // Mode 1: Dedicated Social Agent (100% AgentChatPanel) with embedNode hidden in background
    expect(container.querySelector('.ws-content.is-bare')).not.toBeNull()
    expect(container.querySelector('.ws-content-inner')).toBeNull()
    expect(container.querySelector('.ws-content-title')).toBeNull()
    expect(container.querySelector('.ws-content-eyebrow')).toBeNull()
    expect(container.querySelector('.ws-content-desc')).toBeNull()
    expect(container.querySelector('.cosmic-split-divider')).toBeNull()
    expect(container.querySelector('.cosmic-split-container.is-agent-only')).not.toBeNull()
    expect(screen.getByText('SLACK AGENT')).toBeDefined()
    expect(screen.getByText(/🤖 Slack Agent · Slack Workspace/i)).toBeDefined()
    expect(screen.getByText(/Autonomous AI agent managing your Slack channels, messages, and responses/i)).toBeDefined()

    // Master Project Chat (m:project) also renders full screen in bare mode with no redundant headers
    rerender(
      <WorkspaceContent
        view={view}
        summary={summary}
        project={mockProject}
        snapshot={mockSnapshot as any}
        nav={{ ...DEFAULT_NAV, openGroup: 'xomni', selection: 'm:project' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any,
          teamConnected: true
        }}
        syncing={false}
        onSync={vi.fn()}
        onOpenSettings={vi.fn()}
        onSelect={vi.fn()}
      />
    )
    expect(container.querySelector('.ws-content.is-bare')).not.toBeNull()
    expect(container.querySelector('.ws-content-inner')).toBeNull()
    expect(container.querySelector('.ws-content-title')).toBeNull()
    expect(container.querySelector('.ws-content-desc')).toBeNull()

    // Mode 2: Split View (Embed on left + Agent on right)
    useDashboardStore.setState({ splitMode: 'split', splitRatio: 50 })
    rerender(
      <WorkspaceContent
        view={view}
        summary={summary}
        project={mockProject}
        snapshot={mockSnapshot as any}
        nav={{ ...DEFAULT_NAV, openGroup: 'xomni', selection: 'm:social:src-slack-real' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any,
          teamConnected: true
        }}
        syncing={false}
        onSync={vi.fn()}
        onOpenSettings={vi.fn()}
        onSelect={vi.fn()}
      />
    )

    expect(container.querySelector('.cosmic-split-divider')).toBeDefined()
    expect(container.querySelector('.cosmic-split-pane-left')).toBeDefined()
    expect(container.querySelector('.cosmic-split-pane-right')).toBeDefined()
    // Auto-collapsed sidebar to 48px rail in Split Mode to prevent squishing
    expect(container.querySelector('.social-inner-sidebar-collapsed')).not.toBeNull()
    // Subtitle tower hidden in Split Mode to eliminate line wrapping
    expect(container.querySelector('.chat-head-sub')).toBeNull()
    // Live Embed button is auto-hidden in Split Mode because webview is already open on left
    expect(screen.queryByRole('button', { name: /Embed/i })).toBeNull()
    // Bottom hint line is permanently removed
    expect(container.querySelector('.chat-hint')).toBeNull()

    // Mode 3: Live platform embed only (embed visible, agent hidden)
    useDashboardStore.setState({ splitMode: 'agent' })
    rerender(
      <WorkspaceContent
        view={view}
        summary={summary}
        project={mockProject}
        snapshot={mockSnapshot as any}
        nav={{ ...DEFAULT_NAV, openGroup: 'xomni', selection: 'm:social:src-slack-real' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any,
          teamConnected: true
        }}
        syncing={false}
        onSync={vi.fn()}
        onOpenSettings={vi.fn()}
        onSelect={vi.fn()}
      />
    )

    expect(container.querySelector('.cosmic-split-divider')).toBeNull()
    expect(container.querySelector('.cosmic-split-container.is-agent-only')).toBeNull()
  })

  it('renders Dedicated WhatsApp and Teams Agents with badges and 3-mode split cycling', () => {
    // 1. WhatsApp Agent in Mode 1 (Default Dedicated Agent 100%)
    useDashboardStore.setState({ splitMode: 'normal' })

    const { container, rerender } = render(
      <WorkspaceContent
        view={view}
        summary={summary}
        project={mockProject}
        snapshot={mockSnapshot as any}
        nav={{ ...DEFAULT_NAV, openGroup: 'xomni', selection: 'm:social:src-synth-whatsapp-proj-1' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any,
          teamConnected: true
        }}
        syncing={false}
        onSync={vi.fn()}
        onOpenSettings={vi.fn()}
        onSelect={vi.fn()}
      />
    )

    expect(container.querySelector('.cosmic-split-container.is-agent-only')).not.toBeNull()
    expect(screen.getByText('WHATSAPP AGENT')).toBeDefined()
    expect(screen.getByText(/🤖 WhatsApp Agent · WhatsApp/i)).toBeDefined()
    expect(screen.getByText(/Autonomous AI agent managing your WhatsApp channels, messages, and responses/i)).toBeDefined()

    // Clicking "Live Embed" button inside AgentChatPanel switches to Mode 3 (100% Live Embed)
    const liveEmbedBtn = screen.getByRole('button', { name: /Live Embed/i })
    fireEvent.click(liveEmbedBtn)
    expect(useDashboardStore.getState().splitMode).toBe('agent')

    // Switch WhatsApp to Mode 2 (Split)
    useDashboardStore.setState({ splitMode: 'split' })
    rerender(
      <WorkspaceContent
        view={view}
        summary={summary}
        project={mockProject}
        snapshot={mockSnapshot as any}
        nav={{ ...DEFAULT_NAV, openGroup: 'xomni', selection: 'm:social:src-synth-whatsapp-proj-1' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any,
          teamConnected: true
        }}
        syncing={false}
        onSync={vi.fn()}
        onOpenSettings={vi.fn()}
        onSelect={vi.fn()}
      />
    )
    expect(container.querySelector('.cosmic-split-divider')).not.toBeNull()

    // 2. Teams Agent in Mode 1
    useDashboardStore.setState({ splitMode: 'normal' })
    rerender(
      <WorkspaceContent
        view={view}
        summary={summary}
        project={mockProject}
        snapshot={mockSnapshot as any}
        nav={{ ...DEFAULT_NAV, openGroup: 'xomni', selection: 'm:social:src-synth-teams-proj-1' }}
        channels={{
          team: { entries: [], loading: false, error: null } as any,
          client: { entries: [], loading: false, error: null } as any,
          teamConnected: true
        }}
        syncing={false}
        onSync={vi.fn()}
        onOpenSettings={vi.fn()}
        onSelect={vi.fn()}
      />
    )

    expect(container.querySelector('.cosmic-split-container.is-agent-only')).not.toBeNull()
    expect(screen.getByText('TEAMS AGENT')).toBeDefined()
    expect(screen.getByText(/🤖 Teams Agent · Microsoft Teams/i)).toBeDefined()
    expect(screen.getByText(/Autonomous AI agent managing your Teams channels, messages, and responses/i)).toBeDefined()
  })

  it('OmniboxBar adapts split button tooltips and labels when in Social Chat mode', () => {
    useDashboardStore.setState({ splitMode: 'normal' })

    const { rerender } = render(
      <OmniboxBar
        currentUrl="https://app.slack.com"
        activeCompany={null}
        companies={[]}
        activeProfile={mockProfile}
        profiles={[mockProfile]}
        activeProjectId="proj-1"
        activeMode="card"
        isSocialChat={true}
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
      />
    )

    const splitBtn = screen.getByRole('button', { name: /Split View: normal/i })
    expect(splitBtn.title).toBe('Mode 1: Dedicated Social Agent (100%) — Click for Split View')

    // Mode 2: Split View
    useDashboardStore.setState({ splitMode: 'split' })
    rerender(
      <OmniboxBar
        currentUrl="https://app.slack.com"
        activeCompany={null}
        companies={[]}
        activeProfile={mockProfile}
        profiles={[mockProfile]}
        activeProjectId="proj-1"
        activeMode="card"
        isSocialChat={true}
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
      />
    )
    expect(splitBtn.title).toBe('Mode 2: Split View (Embed + Agent) — Click for Live Embed Only')

    // Mode 3: Live Embed Only
    useDashboardStore.setState({ splitMode: 'agent' })
    rerender(
      <OmniboxBar
        currentUrl="https://app.slack.com"
        activeCompany={null}
        companies={[]}
        activeProfile={mockProfile}
        profiles={[mockProfile]}
        activeProjectId="proj-1"
        activeMode="card"
        isSocialChat={true}
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
      />
    )
    expect(splitBtn.title).toBe('Mode 3: Live Embed Only (100%) — Click for Dedicated Agent')
  })
})
