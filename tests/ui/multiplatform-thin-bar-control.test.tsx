// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import WorkspaceContent from '../../src/renderer/src/components/dashboard/WorkspaceContent'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import type { DashboardProject, DashboardProjectSnapshot } from '../../src/shared/dashboard-contract'
import type { Profile } from '../../src/shared/types'

describe('Multiplatform Vertical Control Sidebar & Re-authenticate Parity', () => {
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
        checkCardAuth: vi.fn().mockResolvedValue(true),
        getSnapshot: vi.fn().mockResolvedValue({ projects: [], updatedAt: new Date().toISOString() }),
        discoverSourceChannels: vi.fn().mockResolvedValue({ channels: [] }),
        updateSource: vi.fn().mockResolvedValue({ ok: true })
      },
      profiles: {
        activateCardSlackEmbed: vi.fn().mockResolvedValue(undefined),
        updateCardSlackEmbedBounds: vi.fn().mockResolvedValue(undefined),
        clearCardSlackEmbed: vi.fn().mockResolvedValue(undefined),
        setEmbedVisible: vi.fn().mockResolvedValue(undefined),
        startAppLogin: vi.fn().mockResolvedValue(undefined)
      },
      app: {
        getSettings: vi.fn().mockResolvedValue({ showScrapeProgressLine: true }),
        onSettingsChanged: vi.fn().mockReturnValue(() => undefined)
      }
    } as any

    useDashboardStore.setState({ rightControlSidebarOpen: true })
  })

  afterEach(() => {
    cleanup()
  })

  const mockProfile: Profile = {
    id: 'prof-1',
    displayName: 'Ashutosh Tester',
    avatarColor: '#6366f1',
    googleAuthStatus: 'not-signed-in',
    createdAt: new Date().toISOString(),
    apps: {
      slack: { sessionStatus: 'signed-in', availableWorkspaces: [], pinnedWorkspaces: [] },
      teams: {
        sessionStatus: 'signed-in',
        availableWorkspaces: [
          {
            teamId: 'teams-home',
            teamName: 'Personal',
            openUrl: 'https://teams.live.com',
            lastSeenAt: new Date().toISOString()
          }
        ],
        pinnedWorkspaces: []
      },
      whatsapp: { sessionStatus: 'signed-in', availableWorkspaces: [], pinnedWorkspaces: [] }
    }
  }

  const mockProjectWithoutSources: DashboardProject = {
    id: 'proj-empty-sources',
    name: 'Fresh Project',
    clientName: 'Test Client',
    profileId: 'prof-1',
    teamId: 'TEAM_1',
    appId: 'slack',
    tokenSource: 'oauth',
    monitors: [],
    sources: [],
    createdAt: new Date().toISOString()
  }

  const mockSnapshot = {
    project: mockProjectWithoutSources,
    summary: 'Mock Summary',
    newMessageCount: 0,
    totalMessageCount: 0,
    completion: 50,
    pace: 'on-track',
    mood: { state: 'calm', signal: 'steady' }
  } as unknown as DashboardProjectSnapshot

  const defaultProps = {
    view: { centre: 'card', leftSidebar: 'show', rightSidebar: 'hide', identity: 'card' } as any,
    summary: {} as any,
    project: mockProjectWithoutSources,
    snapshot: mockSnapshot,
    channels: { teamConnected: true } as any,
    syncing: false,
    onSync: vi.fn(),
    onOpenSettings: vi.fn(),
    onSelect: vi.fn()
  }

  it('renders PlatformControlSidebar with Re-authenticate at the bottom for Teams even without pre-existing source', () => {
    useProfileStore.setState({ profiles: [mockProfile], activeProfileId: 'prof-1' })

    render(
      <WorkspaceContent
        {...defaultProps}
        nav={{ selection: 'c:teams', openGroup: 'slack' } as any}
      />
    )

    // Verify vertical sidebar displays Microsoft Teams and Connected
    expect(screen.getAllByText('Microsoft Teams').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Connected')).toBeDefined()

    // Verify Re-authenticate Workspace exists at the bottom of the sidebar
    const reauthBtn = screen.getByRole('button', { name: /Re-authenticate Workspace/i })
    expect(reauthBtn).toBeDefined()

    // Clicking Re-authenticate calls startAppLogin
    fireEvent.click(reauthBtn)
    expect(window.api.profiles.startAppLogin).toHaveBeenCalledWith('prof-1', 'teams')
  })

  it('renders PlatformControlSidebar with Re-authenticate at the bottom for WhatsApp even without pre-existing source', () => {
    useProfileStore.setState({ profiles: [mockProfile], activeProfileId: 'prof-1' })

    render(
      <WorkspaceContent
        {...defaultProps}
        nav={{ selection: 'c:whatsapp', openGroup: 'slack' } as any}
      />
    )

    // Verify vertical sidebar displays WhatsApp Web and Connected
    expect(screen.getByText('WhatsApp Web')).toBeDefined()
    expect(screen.getByText('Connected')).toBeDefined()

    // Verify Re-authenticate Workspace exists at the bottom of the sidebar
    const reauthBtn = screen.getByRole('button', { name: /Re-authenticate Workspace/i })
    expect(reauthBtn).toBeDefined()

    // Clicking Re-authenticate calls startAppLogin
    fireEvent.click(reauthBtn)
    expect(window.api.profiles.startAppLogin).toHaveBeenCalledWith('prof-1', 'whatsapp')
  })
})
