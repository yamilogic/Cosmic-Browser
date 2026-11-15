// @vitest-environment jsdom
import { render, fireEvent, screen, within, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'
import type { Company } from '../../src/shared/company-contract'
import type { DashboardProject } from '../../src/shared/dashboard-contract'
import type { Profile } from '../../src/shared/types'

describe('Top Navbar Profile & Project Card Dropdown Switchers', () => {
  afterEach(cleanup)

  const mockCompany: Company = {
    id: 'comp-1',
    name: 'Orbit Tech Inc',
    createdAt: '',
    updatedAt: ''
  }

  const mockProfiles: Profile[] = [
    {
      id: 'prof-1',
      displayName: 'Ashutosh-Profile',
      customName: 'Ashutosh-Profile',
      avatarColor: '#f97316',
      createdAt: '',
      googleAuthStatus: 'not-signed-in',
      muted: false,
      apps: {} as any
    },
    {
      id: 'prof-2',
      displayName: 'Secondary-Profile',
      customName: 'Secondary-Profile',
      avatarColor: '#6366f1',
      createdAt: '',
      googleAuthStatus: 'not-signed-in',
      muted: false,
      apps: {} as any
    }
  ]

  const mockProjects: DashboardProject[] = [
    {
      id: 'proj-1',
      name: 'ashutosh-test-02',
      clientName: 'Client-Alpha',
      profileId: 'prof-1',
      teamId: 'team-1',
      appId: 'slack',
      tokenSource: 'oauth',
      monitors: [],
      cardType: 'freelance',
      createdAt: ''
    },
    {
      id: 'proj-2',
      name: 'design-system-v2',
      clientName: 'Acme-Corp',
      profileId: 'prof-1',
      teamId: 'team-2',
      appId: 'slack',
      tokenSource: 'oauth',
      monitors: [],
      cardType: 'freelance',
      createdAt: ''
    }
  ]

  const baseProps = {
    currentUrl: 'cosmic://newtab',
    activeCompany: mockCompany,
    companies: [mockCompany],
    activeProfile: mockProfiles[0],
    profiles: mockProfiles,
    activeProjectId: 'proj-1',
    activeProjectName: 'ashutosh-test-02',
    allProjects: mockProjects,
    onNavigate: vi.fn(),
    onGoBack: vi.fn(),
    onGoForward: vi.fn(),
    onReload: vi.fn(),
    onSelectCompany: vi.fn(),
    onCreateCompany: vi.fn().mockResolvedValue(undefined),
    onSelectProfile: vi.fn(),
    onSelectProject: vi.fn(),
    onToggleFullScreen: vi.fn(),
    onOpenObservability: vi.fn()
  }

  it('renders profile and project card buttons in top navbar', () => {
    const { container } = render(<OmniboxBar {...baseProps} />)
    const profileBtn = screen.getByRole('button', { name: /profile selector/i })
    const cardBtn = screen.getByRole('button', { name: /project card selector/i })

    expect(profileBtn).toBeTruthy()
    expect(cardBtn).toBeTruthy()
    expect(profileBtn.textContent).toContain('Ashutosh-Profile')
    expect(cardBtn.textContent).toContain('ashutosh-test-02')

    // Verify .cosmic-navbar-selectors-group is NOT inside .cosmic-tabs-scroll-area
    const scrollArea = container.querySelector('.cosmic-tabs-scroll-area')
    const selectorsGroup = container.querySelector('.cosmic-navbar-selectors-group')
    expect(scrollArea).toBeTruthy()
    expect(selectorsGroup).toBeTruthy()
    expect(scrollArea?.contains(selectorsGroup)).toBe(false)
  })

  it('toggles profile dropdown menu and displays company header and profile items', () => {
    const onSelectProfile = vi.fn()
    render(<OmniboxBar {...baseProps} onSelectProfile={onSelectProfile} />)

    const profileBtn = screen.getByRole('button', { name: /profile selector/i })
    expect(screen.queryByRole('menu')).toBeNull()

    // Click to open
    fireEvent.click(profileBtn)
    expect(screen.getByRole('menu')).toBeTruthy()
    expect(screen.getByText('🏢 Orbit Tech Inc')).toBeTruthy()
    expect(screen.getByText('▦ All Profiles')).toBeTruthy()
    expect(screen.getByText('👤 Secondary-Profile')).toBeTruthy()

    // Select secondary profile
    fireEvent.click(screen.getByText('👤 Secondary-Profile'))
    expect(onSelectProfile).toHaveBeenCalledWith(mockProfiles[1])
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('toggles project card dropdown and calls onSelectProject with selected card id', () => {
    const onSelectProject = vi.fn()
    render(<OmniboxBar {...baseProps} onSelectProject={onSelectProject} />)

    const cardBtn = screen.getByRole('button', { name: /project card selector/i })
    fireEvent.click(cardBtn)

    const menu = screen.getByRole('menu')
    expect(menu).toBeTruthy()
    expect(within(menu).getByText(/Freelancer Project Cards/i)).toBeTruthy()
    expect(within(menu).getByText('ashutosh-test-02')).toBeTruthy()
    expect(within(menu).getByText('design-system-v2')).toBeTruthy()
    expect(within(menu).getByText('[Acme-Corp]')).toBeTruthy()

    // Click second card
    fireEvent.click(within(menu).getByText('design-system-v2'))
    expect(onSelectProject).toHaveBeenCalledWith('proj-2')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('opening card selector closes profile selector, and pressing Escape closes active dropdown', () => {
    render(<OmniboxBar {...baseProps} />)
    const profileBtn = screen.getByRole('button', { name: /profile selector/i })
    const cardBtn = screen.getByRole('button', { name: /project card selector/i })

    // Open profile
    fireEvent.click(profileBtn)
    expect(screen.getByText('👤 Secondary-Profile')).toBeTruthy()

    // Open card -> closes profile
    fireEvent.click(cardBtn)
    expect(screen.queryByText('👤 Secondary-Profile')).toBeNull()
    expect(screen.getByText('design-system-v2')).toBeTruthy()

    // Press Escape -> closes card menu
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
