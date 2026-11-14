// @vitest-environment jsdom
import { render, fireEvent, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ScopeAvatarMenu } from '../../src/renderer/src/components/browser/ScopeAvatarMenu'
import { ChromiumColonMenu } from '../../src/renderer/src/components/browser/ChromiumColonMenu'
import type { Company } from '../../src/shared/company-contract'
import type { Profile } from '../../src/shared/types'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

describe('ScopeAvatarMenu and ChromiumColonMenu Scope Separation', () => {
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

  it('ScopeAvatarMenu: renders profile header, section cards (freelancer), company observability, and settings', () => {
    const handleSelectProject = vi.fn()
    const handleOpenObservability = vi.fn()
    const handleOpenSettings = vi.fn()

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
      />
    )

    // Open avatar menu
    const avatarBtn = screen.getByRole('button', { name: 'Profile and account menu' })
    expect(avatarBtn).toBeTruthy()
    fireEvent.click(avatarBtn)

    // 1. Profile and Company header
    expect(screen.getByText('Ashutosh-profile')).toBeTruthy()
    expect(screen.getByText('ASHUTOSH2.0')).toBeTruthy()

    // 2. Section Cards (Freelancer)
    expect(screen.getByText('Section Cards (Freelancer)')).toBeTruthy()
    expect(screen.getByText('Ashutosh-testing')).toBeTruthy()
    expect(screen.getByText('Freelancer')).toBeTruthy()
    // Other profile's card is not listed under active profile
    expect(screen.queryByText('Other-Project')).toBeNull()

    // Clicking card triggers onSelectProject
    fireEvent.click(screen.getByText('Ashutosh-testing'))
    expect(handleSelectProject).toHaveBeenCalledWith('card-1')

    // Reopen menu
    fireEvent.click(avatarBtn)

    // 3. Company Observability
    const compObsBtn = screen.getByRole('button', { name: /Company Observability/i })
    expect(compObsBtn).toBeTruthy()
    fireEvent.click(compObsBtn)
    expect(handleOpenObservability).toHaveBeenCalled()

    // Reopen menu
    fireEvent.click(avatarBtn)

    // 4. Settings button
    const settingsBtn = screen.getByRole('button', { name: /Settings/i })
    expect(settingsBtn).toBeTruthy()
    fireEvent.click(settingsBtn)
    expect(handleOpenSettings).toHaveBeenCalled()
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
