// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { PlatformControlSidebar } from '../../src/renderer/src/platforms/components/PlatformControlSidebar'
import { RightTabActionSidebar } from '../../src/renderer/src/platforms/components/RightTabActionSidebar'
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

  it('renders RightTabActionSidebar with [ ⚙️ Slack Control ], [ ℹ️ Tab Information ], and [ 🔄 Re-authenticate ] buttons', () => {
    const handleControl = vi.fn()
    const handleTabInfo = vi.fn()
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
        onOpenTabInfo={handleTabInfo}
        onReauthenticate={handleReauth}
        companyName="Acme Corp"
        profileName="Personal"
        projectName="Ashutosh-testing"
      />
    )

    // Verify Slack Control button exists in sidebar and triggers handler
    const controlBtn = screen.getByRole('button', { name: /Slack Control/i })
    expect(controlBtn).toBeDefined()
    fireEvent.click(controlBtn)
    expect(handleControl).toHaveBeenCalledTimes(1)

    // Verify Tab Info button exists in sidebar and triggers handler
    const tabInfoBtn = screen.getByRole('button', { name: /Tab Information/i })
    expect(tabInfoBtn).toBeDefined()
    fireEvent.click(tabInfoBtn)
    expect(handleTabInfo).toHaveBeenCalledTimes(1)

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
})
