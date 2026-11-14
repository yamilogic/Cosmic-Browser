// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { ScopeAvatarMenu } from '../../src/renderer/src/components/browser/ScopeAvatarMenu'
import { ChromiumColonMenu } from '../../src/renderer/src/components/browser/ChromiumColonMenu'
import type { Company } from '../../src/shared/company-contract'
import type { Profile } from '../../src/shared/types'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

describe('ScopeAvatarMenu and ChromiumColonMenu Scope Separation', () => {
  afterEach(cleanup)
  const mockCompany: Company = {
    id: 'comp-1',
    name: 'ASHUTOSH2.0',
    createdAt: '',
    updatedAt: ''
  }

  const mockActiveProfile: Profile = {
    id: 'prof-1',
    displayName: 'Ashutosh-profile',
    customName: 'Ashutosh-profile',
    avatarColor: '#f97316',
    createdAt: '',
    googleAuthStatus: 'not-signed-in',
    muted: false,
    apps: {} as any,
    customLinks: []
  }

  const mockProjects: DashboardProject[] = [
    {
      id: 'card-1',
      name: 'Ashutosh-testing',
      clientName: 'Client-1',
      profileId: 'prof-1',
      teamId: 'team-1',
      appId: 'slack',
      tokenSource: 'oauth',
      monitors: [],
      cardType: 'freelance',
      createdAt: ''
    },
    {
      id: 'card-2',
      name: 'Other-Project',
      clientName: 'Client-2',
      profileId: 'prof-other',
      teamId: 'team-2',
      appId: 'slack',
      tokenSource: 'oauth',
      monitors: [],
      cardType: 'freelance',
      createdAt: ''
    }
  ]

  it('ScopeAvatarMenu: renders profile header, PROJECT CARDS (Freelancer Cards), quick actions with 6 buttons, rename, and add card', async () => {
    const handleSelectProject = vi.fn()
    const handleOpenObservability = vi.fn()
    const handleOpenSettings = vi.fn()
    const handleNewProject = vi.fn()
    const handleAddPlatform = vi.fn()
    const handleObserver = vi.fn()
    const handleAddProfile = vi.fn()
    const handleProfilesHub = vi.fn()
    const handleRenameProject = vi.fn().mockResolvedValue(undefined)

    render(
      <ScopeAvatarMenu
        activeCompany={mockCompany}
        companies={[mockCompany]}
        activeProfile={mockActiveProfile}
        profiles={[mockActiveProfile]}
        allProjects={mockProjects}
        onSelectProject={handleSelectProject}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
        onOpenObservability={handleOpenObservability}
        onOpenSettings={handleOpenSettings}
        onNewProject={handleNewProject}
        onAddPlatform={handleAddPlatform}
        onObserver={handleObserver}
        onOpenAddProfile={handleAddProfile}
        onOpenProfilesHub={handleProfilesHub}
        onRenameProject={handleRenameProject}
        sidebarButtons={{
          addWebsite: true,
          newProject: true,
          newProfile: true,
          observer: true,
          profilesHub: true
        }}
      />
    )

    // Open avatar menu
    const avatarBtn = screen.getByRole('button', { name: 'Profile and account menu' })
    expect(avatarBtn).toBeTruthy()
    fireEvent.click(avatarBtn)

    // 1. Profile and Company header
    expect(screen.getByText('Ashutosh-profile')).toBeTruthy()
    expect(screen.getByText('ASHUTOSH2.0')).toBeTruthy()

    // 2. PROJECT CARDS (Freelancer Cards)
    expect(screen.getByText('PROJECT CARDS')).toBeTruthy()
    expect(screen.getByText('Freelancer Cards')).toBeTruthy()
    expect(screen.getByText('Ashutosh-testing')).toBeTruthy()
    expect(screen.getByText('Freelancer')).toBeTruthy()
    // Other profile's card is not listed under active profile
    expect(screen.queryByText('Other-Project')).toBeNull()

    // 3. Rename action (✏️) on project card
    const renameBtn = screen.getByRole('button', { name: 'Rename Ashutosh-testing' })
    expect(renameBtn).toBeTruthy()
    fireEvent.click(renameBtn)
    const renameInput = screen.getByDisplayValue('Ashutosh-testing')
    expect(renameInput).toBeTruthy()
    fireEvent.change(renameInput, { target: { value: 'Ashutosh-renamed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(handleRenameProject).toHaveBeenCalledWith('card-1', 'Ashutosh-renamed')

    // 4. '+ Freelancer Project Card' button inside cards section and quick actions
    const addCardBtns = screen.getAllByRole('button', { name: /\+ Freelancer Project Card/i })
    expect(addCardBtns.length).toBe(2)
    fireEvent.click(addCardBtns[0]!)
    expect(handleNewProject).toHaveBeenCalled()

    // Reopen menu
    fireEvent.click(avatarBtn)

    // 5. Quick Actions with all 6 buttons
    expect(screen.getByText('Quick Actions')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Settings/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /\+ Website/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /\+ Profile/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Observer/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Profiles Hub/i })).toBeTruthy()

    // 6. Company Observability
    const compObsBtn = screen.getByRole('button', { name: /Company Observability/i })
    expect(compObsBtn).toBeTruthy()
    fireEvent.click(compObsBtn)
    expect(handleOpenObservability).toHaveBeenCalled()
  })

  it('ScopeAvatarMenu: hides PROJECT CARDS section when showProjectCards is false', () => {
    render(
      <ScopeAvatarMenu
        activeCompany={mockCompany}
        companies={[mockCompany]}
        activeProfile={mockActiveProfile}
        profiles={[mockActiveProfile]}
        allProjects={mockProjects}
        showProjectCards={false}
        onSelectCompany={vi.fn()}
        onCreateCompany={vi.fn().mockResolvedValue(undefined)}
        onSelectProfile={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Profile and account menu' }))
    expect(screen.queryByText('PROJECT CARDS')).toBeNull()
  })

  it('ChromiumColonMenu: renders Application Observability and Zoom controls only', () => {
    const handleObserver = vi.fn()
    const handleToggleFullScreen = vi.fn()

    render(
      <ChromiumColonMenu
        onObserver={handleObserver}
        onToggleFullScreen={handleToggleFullScreen}
      />
    )

    // Open colon menu
    fireEvent.click(screen.getByRole('button', { name: 'Browser menu' }))

    // 1. Whole-application observability
    const appObsBtn = screen.getByRole('button', { name: /Application Observability/i })
    expect(appObsBtn).toBeTruthy()
    expect(screen.getByText('Whole App')).toBeTruthy()
    fireEvent.click(appObsBtn)
    expect(handleObserver).toHaveBeenCalled()

    // Reopen colon menu
    fireEvent.click(screen.getByRole('button', { name: 'Browser menu' }))

    // 2. Zoom controls
    expect(screen.getByText('Zoom')).toBeTruthy()
    expect(screen.getByText('100%')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByText('110%')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(screen.getByText('100%')).toBeTruthy()

    // Full screen
    fireEvent.click(screen.getByRole('button', { name: 'Full screen' }))
    expect(handleToggleFullScreen).toHaveBeenCalled()

    // 3. Confirm absence of company-level influence or redundant items
    expect(screen.queryByRole('button', { name: /Company Observability/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /Add Website/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /New Project Card/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /New tab/i })).toBeNull()
  })
})
