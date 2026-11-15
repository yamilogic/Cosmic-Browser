// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { PlatformControlSidebar } from '../../src/renderer/src/platforms/components/PlatformControlSidebar'
import { RightTabActionSidebar } from '../../src/renderer/src/platforms/components/RightTabActionSidebar'
import { CosmicSidebarNav } from '../../src/renderer/src/components/dashboard/CosmicSidebarNav'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import type { DashboardProject, ProjectSource } from '../../src/shared/dashboard-contract'

describe('Bookmarks Bar Platform Control & Vertical Resizable Sidebar', () => {
  beforeEach(() => {
    class MockResizeObserver {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    }
    window.ResizeObserver = MockResizeObserver as any
    global.ResizeObserver = MockResizeObserver as any

    window.api = {
      dashboard: {
        getSnapshot: vi.fn().mockResolvedValue({ projects: [], updatedAt: new Date().toISOString() }),
        discoverSourceChannels: vi.fn().mockResolvedValue({ channels: [] }),
        updateSource: vi.fn().mockResolvedValue({ ok: true })
      },
      profiles: {
        startAppLogin: vi.fn().mockResolvedValue(undefined)
      }
    } as any
  })

  afterEach(() => {
    cleanup()
  })

  const mockProject: DashboardProject = {
    id: 'proj-1',
    name: 'AgentWork Testing',
    clientName: 'Client Alpha',
    profileId: 'prof-1',
    teamId: 'TEAM_1',
    appId: 'slack',
    tokenSource: 'oauth',
    monitors: [],
    sources: [],
    createdAt: new Date().toISOString()
  }

  const mockSource: ProjectSource = {
    id: 'src-slack-1',
    kind: 'browser',
    platform: 'slack',
    profileId: 'prof-1',
    workspaceId: 'T12345',
    workspaceName: 'AgentWork Workspace',
    enabled: true,
    channels: [
      { id: 'C001', name: 'general', enabled: true, agentRead: true, agentWrite: false, autoReply: false },
      { id: 'C002', name: 'random', enabled: false, agentRead: false, agentWrite: false, autoReply: false }
    ],
    role: 'ours',
    backfillDays: 7,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }

  it('renders only the right [ ▯ ] collapse toggle in bookmarks bar without redundant platform control button', () => {
    const handleToggleRight = vi.fn()

    render(
      <OmniboxBar
        currentUrl="https://app.slack.com/client/T12345"
        activeCompany={null}
        companies={[]}
        activeProfile={null}
        profiles={[]}
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
        rightSidebarOpen={false}
        onToggleRightSidebar={handleToggleRight}
      />
    )

    // Redundant platform control button must NOT exist in the bookmarks bar
    expect(screen.queryByRole('button', { name: /Slack Control/i })).toBeNull()

    // Clean right collapse toggle exists and triggers handleToggleRight
    const toggleBtn = screen.getByRole('button', { name: /Show control sidebar/i })
    expect(toggleBtn).toBeDefined()
    fireEvent.click(toggleBtn)
    expect(handleToggleRight).toHaveBeenCalledTimes(1)
  })

  it('renders RightTabActionSidebar with comprehensive inline tab info and [ ⚙️ Slack Control ], [ 🔄 Re-authenticate ] without separate modal button', () => {
    const handleControl = vi.fn()
    const handleReauth = vi.fn()

    render(
      <RightTabActionSidebar
        open={true}
        onClose={vi.fn()}
        currentUrl="https://app.slack.com/client/T12345"
        activeTabTitle="agentworkprojecttesting"
        platformControl={{
          platform: 'slack',
          label: 'Slack Control',
          onClick: handleControl
        }}
        onReauthenticate={handleReauth}
        companyName="Acme Corp"
        profileName="Personal"
        projectName="Ashutosh-testing"
        projectClient="Client Beta"
        platform="slack"
        connectionStatus="Connected"
      />
    )

    // Verify inline info card displays all details
    expect(screen.getByText('agentworkprojecttesting')).toBeDefined()
    expect(screen.getByText(/Acme Corp/i)).toBeDefined()
    expect(screen.getByText(/Personal/i)).toBeDefined()
    expect(screen.getByText(/Ashutosh-testing/i)).toBeDefined()
    expect(screen.getByText(/Client Beta/i)).toBeDefined()
    expect(screen.getByText(/Connected/i)).toBeDefined()
    expect(screen.getByText('⚡ SLACK')).toBeDefined()

    // Verify Slack Control button exists in sidebar and triggers handler
    const controlBtn = screen.getByRole('button', { name: /Slack Control/i })
    expect(controlBtn).toBeDefined()
    fireEvent.click(controlBtn)
    expect(handleControl).toHaveBeenCalledTimes(1)

    // Redundant Tab Information button must NOT exist
    expect(screen.queryByRole('button', { name: /Tab Information/i })).toBeNull()

    // Verify Re-authenticate button exists in sidebar and triggers handler
    const reauthBtn = screen.getByRole('button', { name: /Re-authenticate Workspace/i })
    expect(reauthBtn).toBeDefined()
    fireEvent.click(reauthBtn)
    expect(handleReauth).toHaveBeenCalledTimes(1)
  })

  it('renders PlatformControlSidebar with header, tabs, 4-tier channel checkboxes, and sticky bottom re-authenticate button', () => {
    const handleClose = vi.fn()
    const handleReauth = vi.fn()

    render(
      <PlatformControlSidebar
        open={true}
        platform="slack"
        project={mockProject}
        source={mockSource}
        onClose={handleClose}
        onReauthenticate={handleReauth}
      />
    )

    // Header checks
    expect(screen.getByText('Slack Workspace')).toBeDefined()
    expect(screen.getByText('Connected')).toBeDefined()

    // Close button
    const closeBtn = screen.getByRole('button', { name: /Close sidebar/i })
    fireEvent.click(closeBtn)
    expect(handleClose).toHaveBeenCalledTimes(1)

    // Tabs
    expect(screen.getByRole('tab', { name: /Channels/i })).toBeDefined()
    expect(screen.getByRole('tab', { name: /Schedules & Scrape/i })).toBeDefined()
    expect(screen.getByRole('tab', { name: /Audit Logs/i })).toBeDefined()

    // Channels list
    expect(screen.getByText('#general')).toBeDefined()
    expect(screen.getByText('#random')).toBeDefined()

    // Stacked 4-tier checkboxes exist
    expect(screen.getAllByText(/Dash/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Read/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Write/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Auto/i).length).toBeGreaterThan(0)

    // Re-authenticate Workspace button pinned at bottom
    const reauthBtn = screen.getByRole('button', { name: /Re-authenticate Workspace/i })
    expect(reauthBtn).toBeDefined()
    fireEvent.click(reauthBtn)
    expect(handleReauth).toHaveBeenCalledTimes(1)
  })

  it('renders pinned project cards in bookmarks bar and replaces hardcoded websites', () => {
    const handleSelectPinned = vi.fn()
    const pinnedProject1: DashboardProject = {
      ...mockProject,
      id: 'proj-pinned-1',
      name: 'Ashutosh-testing'
    }
    const pinnedProject2: DashboardProject = {
      ...mockProject,
      id: 'proj-pinned-2',
      name: 'Acme-Analytics'
    }

    render(
      <OmniboxBar
        currentUrl="https://app.slack.com/client/T12345"
        activeCompany={null}
        companies={[]}
        activeProfile={null}
        profiles={[]}
        pinnedProjects={[pinnedProject1, pinnedProject2]}
        activeProjectId="proj-pinned-1"
        onSelectPinnedProject={handleSelectPinned}
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
        rightSidebarOpen={false}
        onToggleRightSidebar={vi.fn()}
      />
    )

    // Hardcoded websites MUST NOT exist
    expect(screen.queryByText('Claude')).toBeNull()
    expect(screen.queryByText('ChatGPT')).toBeNull()
    expect(screen.queryByText('GitHub')).toBeNull()
    expect(screen.queryByText('WhatsApp')).toBeNull()
    expect(screen.queryByText('DeepSeek')).toBeNull()
    expect(screen.queryByText('YouTube')).toBeNull()

    // Pinned projects are rendered as buttons with folder icon and name
    expect(screen.getByText('Ashutosh-testing')).toBeDefined()
    expect(screen.getByText('Acme-Analytics')).toBeDefined()

    // Active project has 'is-active' class
    const activeBtn = screen.getByRole('button', { name: /Ashutosh-testing/i })
    expect(activeBtn.className).toContain('is-active')

    // Clicking pinned project calls onSelectPinnedProject
    const secondBtn = screen.getByRole('button', { name: /Acme-Analytics/i })
    expect(secondBtn.className).not.toContain('is-active')
    fireEvent.click(secondBtn)
    expect(handleSelectPinned).toHaveBeenCalledWith('proj-pinned-2')
  })

  it('shows empty hint in bookmarks bar when no projects are pinned', () => {
    render(
      <OmniboxBar
        currentUrl="https://app.slack.com/client/T12345"
        activeCompany={null}
        companies={[]}
        activeProfile={null}
        profiles={[]}
        pinnedProjects={[]}
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
        rightSidebarOpen={false}
        onToggleRightSidebar={vi.fn()}
      />
    )

    expect(
      screen.getByText('Pin project cards from the sidebar to bookmark them here')
    ).toBeDefined()
  })

  it('renders pin button in CosmicSidebarNav and clicking pin updates pinnedOrder in store', () => {
    const projA: DashboardProject = {
      ...mockProject,
      id: 'proj-cosmic-a',
      name: 'Project Alpha'
    }
    const projB: DashboardProject = {
      ...mockProject,
      id: 'proj-cosmic-b',
      name: 'Project Beta'
    }

    const setPinnedOrderMock = vi.fn()
    useDashboardStore.setState({
      cosmicLevel1: 'all',
      cosmicSelectedCardId: 'proj-cosmic-a',
      snapshot: {
        projects: [
          { project: projA, stats: {} as any },
          { project: projB, stats: {} as any }
        ],
        pinnedOrder: ['proj-cosmic-b'],
        updatedAt: new Date().toISOString()
      } as any,
      setPinnedOrder: setPinnedOrderMock
    })

    render(<CosmicSidebarNav />)

    // Verify Project Beta (pinned) floats before Project Alpha
    const pinBetaBtn = screen.getByRole('button', { name: /Unpin Project Beta/i })
    expect(pinBetaBtn).toBeDefined()
    expect(pinBetaBtn.getAttribute('aria-pressed')).toBe('true')
    expect(pinBetaBtn.className).toContain('is-pinned')

    const pinAlphaBtn = screen.getByRole('button', { name: /Pin Project Alpha/i })
    expect(pinAlphaBtn).toBeDefined()
    expect(pinAlphaBtn.getAttribute('aria-pressed')).toBe('false')
    expect(pinAlphaBtn.className).not.toContain('is-pinned')

    // Clicking pin on Alpha pins it
    fireEvent.click(pinAlphaBtn)
    expect(setPinnedOrderMock).toHaveBeenCalledWith(['proj-cosmic-a', 'proj-cosmic-b'])

    // Clicking unpin on Beta unpins it
    fireEvent.click(pinBetaBtn)
    expect(setPinnedOrderMock).toHaveBeenCalledWith([])
  })

  it('renders sticky footer for Re-authenticate Workspace and auto-adjusting Profile Identity in RightTabActionSidebar', () => {
    const handleReauth = vi.fn()

    const { container } = render(
      <RightTabActionSidebar
        open={true}
        onClose={vi.fn()}
        currentUrl="https://app.slack.com/client/T12345"
        activeTabTitle="Ashutosh-testing"
        onReauthenticate={handleReauth}
        companyName="Acme Corp"
        profileName="ashutoshknp12@gmail.com"
        projectName="Ashutosh-testing"
        projectClient="Client Beta"
        platform="slack"
        connectionStatus="Connected"
      />
    )

    // Sticky footer exists at bottom and contains the re-authenticate button
    const stickyFooter = container.querySelector('.right-sidebar-sticky-footer')
    expect(stickyFooter).toBeDefined()
    expect(stickyFooter).not.toBeNull()

    const reauthBtn = screen.getByRole('button', { name: /Re-authenticate Workspace/i })
    expect(reauthBtn).toBeDefined()
    expect(stickyFooter!.contains(reauthBtn)).toBe(true)

    // Profile Identity displays full email cleanly
    expect(screen.getByText('ashutoshknp12@gmail.com')).toBeDefined()
  })

  it('isolates tabs in .cosmic-tabs-scroll-area and locks Settings and window controls in .cosmic-tabs-locked-controls', () => {
    const { container } = render(
      <OmniboxBar
        currentUrl="https://app.slack.com/client/T12345"
        activeCompany={null}
        companies={[]}
        activeProfile={null}
        profiles={[]}
        tabs={[
          { id: 'tab-1', title: 'Google', url: 'https://google.com' },
          { id: 'tab-2', title: 'GitHub', url: 'https://github.com' }
        ]}
        activeTabId="tab-1"
        activeMode="card"
        cardSettingsTab={{
          id: 'settings',
          title: 'Settings',
          icon: '⚙',
          onClick: vi.fn(),
          isActive: false
        }}
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
        rightSidebarOpen={false}
        onToggleRightSidebar={vi.fn()}
      />
    )

    const scrollArea = container.querySelector('.cosmic-tabs-scroll-area')
    expect(scrollArea).toBeDefined()
    expect(scrollArea).not.toBeNull()

    const newTabBtn = screen.getByRole('button', { name: /Open new tab/i })
    expect(scrollArea!.contains(newTabBtn)).toBe(true)

    const lockedControls = container.querySelector('.cosmic-tabs-locked-controls')
    expect(lockedControls).toBeDefined()
    expect(lockedControls).not.toBeNull()

    const winControls = container.querySelector('.cosmic-window-controls')
    expect(lockedControls!.contains(winControls!)).toBe(true)
  })

  it('renders clean single level1 dropdown in CosmicSidebarNav and lists cards directly without second card dropdown', () => {
    const proj1: DashboardProject = {
      ...mockProject,
      id: 'proj-cascade-1',
      name: 'Alpha Project',
      profileId: 'prof-1'
    }
    const proj2: DashboardProject = {
      ...mockProject,
      id: 'proj-cascade-2',
      name: 'Beta Project',
      profileId: 'prof-2'
    }

    const setCosmicNavMock = vi.fn()
    const setBasicNavMock = vi.fn()
    useDashboardStore.setState({
      cosmicLevel1: 'all',
      cosmicSelectedCardId: null,
      snapshot: {
        projects: [
          { project: proj1, stats: {} as any },
          { project: proj2, stats: {} as any }
        ],
        pinnedOrder: [],
        updatedAt: new Date().toISOString()
      } as any,
      setCosmicNavigation: setCosmicNavMock,
      setBasicNavigation: setBasicNavMock
    })

    render(<CosmicSidebarNav />)

    // Clean Level 1 select
    const profileSelect = screen.getByLabelText('Dashboard') as HTMLSelectElement
    expect(profileSelect).toBeDefined()

    // No redundant project card dropdown in sidebar
    expect(screen.queryByLabelText('Select Project Card')).toBeNull()

    // Cards are listed directly in sidebar
    const alphaCard = screen.getByText('Alpha Project')
    expect(alphaCard).toBeDefined()
    fireEvent.click(alphaCard)
    expect(setCosmicNavMock).toHaveBeenCalledWith('all', 'proj-cascade-1')
  })

  it('renders 48px slim rail in collapsed mode with Current Tab and Current Agent buttons', () => {
    const handleToggleOpen = vi.fn()
    const { container } = render(
      <RightTabActionSidebar
        open={false}
        onClose={vi.fn()}
        onToggleOpen={handleToggleOpen}
        activeTabTitle="Slack Workspace"
        projectName="Ashutosh-testing"
        platform="slack"
      />
    )

    // Collapsed rail exists with 48px width class
    const rail = container.querySelector('.right-tab-action-sidebar.is-collapsed')
    expect(rail).toBeDefined()
    expect(rail).not.toBeNull()

    // Button 1: Current Tab
    const tabBtn = screen.getByTestId('right-rail-tab-btn')
    expect(tabBtn).toBeDefined()
    expect(tabBtn.getAttribute('title')).toContain('Current Tab')

    // Button 2: Current Agent
    const agentBtn = screen.getByTestId('right-rail-agent-btn')
    expect(agentBtn).toBeDefined()
    expect(agentBtn.getAttribute('title')).toContain('Current Agent')

    // Clicking Current Agent opens the sidebar
    fireEvent.click(agentBtn)
    expect(handleToggleOpen).toHaveBeenCalledTimes(1)
  })

  it('renders expanded dual-panel with tab pills, agent info, and one-click split view button', () => {
    const handleToggleSplit = vi.fn()
    const handleClose = vi.fn()

    const { rerender } = render(
      <RightTabActionSidebar
        open={true}
        onClose={handleClose}
        currentUrl="https://app.slack.com/client/T123"
        activeTabTitle="agentworkprojecttesting"
        companyName="Ashutosh2.0"
        projectName="Ashutosh-testing"
        projectClient="client-01"
        platform="slack"
        agentName="Slack Agent"
        agentModel="nvidia/nemotron-3.5-super-vl-120b-a12b"
        agentWriteEnabled={true}
        isSplitMode={false}
        onToggleSplitView={handleToggleSplit}
        defaultView="tab"
      />
    )

    // Header has dual tab pills
    const tabViewBtn = screen.getByTestId('right-sidebar-tab-view-btn')
    const agentViewBtn = screen.getByTestId('right-sidebar-agent-view-btn')
    expect(tabViewBtn).toBeDefined()
    expect(agentViewBtn).toBeDefined()

    // Switch to Current Agent view
    fireEvent.click(agentViewBtn)

    // Current Agent card displays agent title, project card, and model
    expect(screen.getByText('Slack Agent')).toBeDefined()
    expect(screen.getByText(/Ashutosh-testing/)).toBeDefined()
    expect(screen.getByText(/Nemotron 3.5/)).toBeDefined()
    expect(screen.getByText(/Write Enabled/)).toBeDefined()

    // Split View Action Button is present
    const splitBtn = screen.getByTestId('right-sidebar-split-trigger-btn')
    expect(splitBtn).toBeDefined()
    expect(screen.getByText('Open in Split View (50/50)')).toBeDefined()

    // Clicking triggers split view toggle
    fireEvent.click(splitBtn)
    expect(handleToggleSplit).toHaveBeenCalledTimes(1)

    // Re-render in split mode active
    rerender(
      <RightTabActionSidebar
        open={true}
        onClose={handleClose}
        currentUrl="https://app.slack.com/client/T123"
        activeTabTitle="agentworkprojecttesting"
        companyName="Ashutosh2.0"
        projectName="Ashutosh-testing"
        projectClient="client-01"
        platform="slack"
        agentName="Slack Agent"
        agentModel="nvidia/nemotron-3.5-super-vl-120b-a12b"
        agentWriteEnabled={true}
        isSplitMode={true}
        onToggleSplitView={handleToggleSplit}
        defaultView="agent"
      />
    )

    expect(screen.getByText('Split View Active (50/50)')).toBeDefined()
  })
})
