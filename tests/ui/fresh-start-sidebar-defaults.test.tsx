// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { ProfileSidebar } from '../../src/renderer/src/components/ProfileSidebar'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import { ChromiumColonMenu } from '../../src/renderer/src/components/browser/ChromiumColonMenu'
import { DEFAULT_APP_SETTINGS } from '../../src/shared/ipc-contract'
import type { Profile } from '../../src/shared/types'

describe('Fresh Start Sidebar Defaults & Recents Cleanup', () => {
  afterEach(() => {
    cleanup()
  })
  const mockProfiles: Profile[] = [
    {
      id: 'p1',
      displayName: 'Ashutosh-Profile',
      avatarColor: '#8b5cf6',
      googleAuthStatus: 'not-signed-in',
      apps: {
        slack: {
          sessionStatus: 'signed-in',
          availableWorkspaces: [
            {
              teamId: 'T1',
              teamName: 'Acme Slack',
              openUrl: 'https://acme.slack.com',
              lastSeenAt: '2026-11-01T00:00:00.000Z'
            }
          ],
          pinnedWorkspaces: []
        },
        teams: {
          sessionStatus: 'signed-in',
          availableWorkspaces: [
            {
              teamId: 'T2',
              teamName: 'Personal',
              openUrl: 'https://teams.microsoft.com',
              lastSeenAt: '2026-11-01T00:00:00.000Z'
            }
          ],
          pinnedWorkspaces: []
        },
        whatsapp: {
          sessionStatus: 'not-signed-in',
          availableWorkspaces: [],
          pinnedWorkspaces: []
        }
      },
      customLinks: [],
      createdAt: '2026-11-01T00:00:00.000Z'
    }
  ]

  const defaultProps = {
    profiles: mockProfiles,
    activeProfileId: null,
    activeAppId: null,
    selectedTeamId: null,
    syncingProfileId: null,
    email: '',
    onEmailChange: vi.fn(),
    googleBusy: false,
    statusLine: '',
    unreadCounts: {},
    recentWorkspaces: [],
    onAddGoogle: vi.fn(),
    onCancelGoogle: vi.fn(),
    onToggleSidebar: vi.fn(),
    onSelect: vi.fn(),
    onSelectApp: vi.fn(),
    onDelete: vi.fn(),
    onRename: vi.fn(),
    onToggleMute: vi.fn(),
    onReorder: vi.fn(),
    onOpenInSplit: vi.fn(),
    onOpenWorkspace: vi.fn(),
    onSyncWorkspaces: vi.fn(),
    onPinFromAvailable: vi.fn(),
    onUnpin: vi.fn(),
    onDismissError: vi.fn(),
    onAddPlatform: vi.fn()
  }

  it('verifies DEFAULT_APP_SETTINGS contracts for fresh start', () => {
    expect(DEFAULT_APP_SETTINGS.sidebarLook).toBe('basic')
    expect(DEFAULT_APP_SETTINGS.showLookSwitcher).toBe(false)
    expect(DEFAULT_APP_SETTINGS.showGoogleEmailInputInSidebar).toBe(true)
    expect(DEFAULT_APP_SETTINGS.showProjectCardsInProfileMenu).toBe(true)
    expect(DEFAULT_APP_SETTINGS.sidebarButtons).toEqual({
      addWebsite: false,
      newProject: false,
      newProfile: false,
      observer: false,
      profilesHub: false
    })
  })

  it('hides the 4 look switcher buttons on fresh start by default while keeping Basic active', () => {
    render(
      <ProfileSidebar
        {...defaultProps}
      />
    )

    expect(screen.queryByRole('group', { name: /Sidebar Appearance Look/i })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Basic' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Minimal' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cosmic' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Ancient' })).toBeNull()
  })

  it('renders the look switcher dropdown in OmniboxBar when explicitly enabled in settings', () => {
    const { container } = render(
      <OmniboxBar
        currentUrl=""
        activeCompany={null}
        companies={[]}
        activeProfile={null}
        profiles={[]}
        onNavigate={vi.fn()}
        onGoBack={vi.fn()}
        onGoForward={vi.fn()}
        onReload={vi.fn()}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn(async () => {})}
        onSelectProfile={vi.fn()}
        onToggleRightSidebar={vi.fn()}
        onToggleFullScreen={vi.fn()}
        onOpenObservability={vi.fn()}
        onToggleSidebar={vi.fn()}
        showLookSwitcher={true}
        onSelectLook={vi.fn()}
      />
    )

    expect(container.querySelector('.cosmic-look-dropdown-container')).toBeTruthy()
  })

  it('hides Recent section on fresh start when recentWorkspaces is empty even if profiles have workspaces', () => {
    const { container } = render(
      <ProfileSidebar
        {...defaultProps}
        recentWorkspaces={[]}
      />
    )

    // Should NOT render recent-strip
    expect(container.querySelector('.recent-strip')).toBeNull()
    expect(screen.queryByText('Recent')).toBeNull()
  })

  it('renders Recent section once a workspace has been explicitly opened into recentWorkspaces', () => {
    render(
      <ProfileSidebar
        {...defaultProps}
        recentWorkspaces={[
          {
            profileId: 'p1',
            appId: 'teams',
            teamId: 'T2',
            label: 'Personal',
            at: '2026-11-02T10:00:00.000Z'
          }
        ]}
      />
    )

    expect(screen.getByText('Recent')).toBeTruthy()
    expect(screen.getByText('Personal')).toBeTruthy()
  })

  it('renders Google email input and Continue with Google on fresh start by default', () => {
    render(
      <ProfileSidebar
        {...defaultProps}
      />
    )

    expect(screen.getByLabelText(/Google email/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeTruthy()
  })

  it('hides Google email input when explicitly disabled', () => {
    render(
      <ProfileSidebar
        {...defaultProps}
        showGoogleEmailInputInSidebar={false}
      />
    )

    expect(screen.queryByLabelText(/Google email/i)).toBeNull()
    expect(screen.queryByRole('button', { name: /Continue with Google/i })).toBeNull()
  })

  it('renders bottom action container with Settings permanent anchor and toggles', () => {
    const { container, rerender } = render(
      <ProfileSidebar
        {...defaultProps}
        onOpenAccountsSettings={vi.fn()}
      />
    )

    // Permanent Settings button is present in bottom container
    expect(container.querySelector('.nav-action-compact-container')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Settings' })).toBeTruthy()

    // When newProject is enabled, renders + Freelancer Card
    rerender(
      <ProfileSidebar
        {...defaultProps}
        onOpenAccountsSettings={vi.fn()}
        onNewProject={vi.fn()}
        sidebarButtons={{
          addWebsite: false,
          newProject: true,
          newProfile: false,
          observer: false,
          profilesHub: false
        }}
      />
    )
    expect(screen.getByRole('button', { name: 'New Freelancer Project Card' })).toBeTruthy()
    expect(screen.getByText('+ Freelancer Card')).toBeTruthy()
  })

  it('shows streamlined Application Observability and Zoom controls in ChromiumColonMenu', () => {
    const onObserver = vi.fn()
    render(
      <ChromiumColonMenu
        onObserver={onObserver}
        sidebarButtons={DEFAULT_APP_SETTINGS.sidebarButtons}
      />
    )

    // Open colon menu
    fireEvent.click(screen.getByRole('button', { name: 'Browser menu' }))

    // Application Observability is present
    const observerBtn = screen.getByRole('button', { name: /Application Observability/i })
    expect(observerBtn).toBeTruthy()

    // Zoom controls are present
    expect(screen.getByText('Zoom')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeTruthy()

    // Clicking observer button calls callback
    fireEvent.click(observerBtn)
    expect(onObserver).toHaveBeenCalled()

    // Other company/browser noise is strictly excluded
    expect(screen.queryByRole('button', { name: /Add Website/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /New Project Card/i })).toBeNull()
  })

  it('keeps ChromiumColonMenu free of company-level influence', () => {
    render(
      <ChromiumColonMenu
        onAddPlatform={vi.fn()}
        onNewProject={vi.fn()}
        onObserver={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    )

    // Open colon menu
    fireEvent.click(screen.getByRole('button', { name: 'Browser menu' }))

    // Confirms colon menu only contains application observability and zoom
    expect(screen.getByRole('button', { name: /Application Observability/i })).toBeTruthy()
    expect(screen.getByText('Zoom')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Add Website/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /New Project Card/i })).toBeNull()
  })
})
