// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { OmniboxBar, type ProjectCardTabItem } from '../../src/renderer/src/components/browser/OmniboxBar'
import { getBaseLayoutItems } from '../../src/shared/base-app-presets'
import type { DashboardProject } from '../../src/shared/dashboard-contract'
import type { Profile } from '../../src/shared/types'

describe('Top Tab Navbar Base Websites & App Presets Synchronization', () => {
  afterEach(cleanup)

  const mockProject: DashboardProject = {
    id: 'proj-1',
    name: 'Freelancer-Workspace',
    clientName: 'Client-Alpha',
    profileId: 'prof-1',
    teamId: 'team-1',
    appId: 'slack',
    tokenSource: 'oauth',
    monitors: [],
    cardType: 'freelance',
    createdAt: ''
  }

  const mockProfile: Profile = {
    id: 'prof-1',
    displayName: 'Ashutosh',
    customName: 'Ashutosh',
    avatarColor: '#f97316',
    createdAt: '',
    googleAuthStatus: 'not-signed-in',
    muted: false,
    apps: {} as any,
    customLinks: [
      { id: 'custom-link-1', name: 'My Portfolio', url: 'https://example.com/portfolio', order: 0, createdAt: '', partition: 'default' }
    ]
  }

  const defaultOmniboxProps = {
    currentUrl: '',
    activeCompany: null,
    companies: [],
    activeProfile: mockProfile,
    profiles: [mockProfile],
    onNavigate: vi.fn(),
    onGoBack: vi.fn(),
    onGoForward: vi.fn(),
    onReload: vi.fn(),
    onSelectCompany: vi.fn(),
    onCreateCompany: vi.fn().mockResolvedValue(undefined),
    onSelectProfile: vi.fn(),
    onToggleFullScreen: vi.fn(),
    onOpenObservability: vi.fn()
  }

  it('getBaseLayoutItems returns correct preset websites for Option 1, Option 2, Option 3, and Option 0', () => {
    // Option 1 (Default): 3 apps
    const standard = getBaseLayoutItems('standard')
    expect(standard.map((p) => p.name)).toEqual(['Slack', 'Microsoft Teams', 'WhatsApp'])

    // Option 2 (Extended): 3 apps + Claude, ChatGPT
    const extended = getBaseLayoutItems('extended')
    expect(extended.map((p) => p.name)).toEqual(['Slack', 'Microsoft Teams', 'WhatsApp', 'Claude', 'ChatGPT'])

    // Option 3 (All-in-One): 3 apps + 6 top tools
    const full = getBaseLayoutItems('full')
    expect(full.map((p) => p.name)).toEqual([
      'Slack',
      'Microsoft Teams',
      'WhatsApp',
      'Claude',
      'ChatGPT',
      'Perplexity',
      'GitHub',
      'Notion',
      'Linear'
    ])

    // Option 0 (Minimal): none
    const none = getBaseLayoutItems('none')
    expect(none).toEqual([])
  })

  it('OmniboxBar: renders Option 1 (Default) tabs: Dashboard, AI, Slack, Teams, WhatsApp', () => {
    const handleSelectTab = vi.fn()
    const baseItems = getBaseLayoutItems('standard')

    const cardTabs: ProjectCardTabItem[] = [
      { id: 'dashboard', title: 'Dashboard', icon: '▦', isActive: true, onClick: handleSelectTab },
      { id: 'ai', title: 'Talk to Project AI', icon: '🤖', isActive: false, onClick: handleSelectTab },
      ...baseItems.map((p) => ({
        id: p.appId || p.id,
        title: p.name,
        icon: p.icon || '🌐',
        isActive: false,
        onClick: handleSelectTab
      }))
    ]

    render(
      <OmniboxBar
        {...defaultOmniboxProps}
        activeProjectName="Freelancer-Workspace"
        activeProjectId="proj-1"
        allProjects={[mockProject]}
        cardTabs={cardTabs}
        activeMode="card"
        tabs={[]}
      />
    )

    expect(screen.getByText('Dashboard')).toBeTruthy()
    expect(screen.getByText('Talk to Project AI')).toBeTruthy()
    expect(screen.getByText('Slack')).toBeTruthy()
    expect(screen.getByText('Microsoft Teams')).toBeTruthy()
    expect(screen.getByText('WhatsApp')).toBeTruthy()
  })

  it('OmniboxBar: renders Option 2 (Extended) with Claude and ChatGPT tabs and triggers clicks', () => {
    const handleSelectTab = vi.fn()
    const baseItems = getBaseLayoutItems('extended')

    const cardTabs: ProjectCardTabItem[] = [
      { id: 'dashboard', title: 'Dashboard', icon: '▦', isActive: false, onClick: vi.fn() },
      { id: 'ai', title: 'Talk to Project AI', icon: '🤖', isActive: false, onClick: vi.fn() },
      ...baseItems.map((p) => ({
        id: p.appId || `c:preset:${p.id}`,
        title: p.name,
        icon: p.icon || '🌐',
        isActive: p.id === 'claude',
        onClick: () => handleSelectTab(p.id)
      }))
    ]

    render(
      <OmniboxBar
        {...defaultOmniboxProps}
        activeProjectName="Freelancer-Workspace"
        activeProjectId="proj-1"
        allProjects={[mockProject]}
        cardTabs={cardTabs}
        activeMode="card"
        tabs={[]}
      />
    )

    // Option 2 websites
    expect(screen.getByText('Claude')).toBeTruthy()
    expect(screen.getByText('ChatGPT')).toBeTruthy()

    // Click Claude tab
    const claudeTab = screen.getByRole('tab', { name: /Claude/i })
    expect(claudeTab).toBeTruthy()
    fireEvent.click(claudeTab)
    expect(handleSelectTab).toHaveBeenCalledWith('claude')
  })

  it('OmniboxBar: renders Option 3 (All-in-One) with all 9 base websites & apps plus custom user websites', () => {
    const baseItems = getBaseLayoutItems('full')

    const cardTabs: ProjectCardTabItem[] = [
      { id: 'dashboard', title: 'Dashboard', icon: '▦', isActive: false, onClick: vi.fn() },
      { id: 'ai', title: 'Talk to Project AI', icon: '🤖', isActive: false, onClick: vi.fn() },
      ...baseItems.map((p) => ({
        id: p.appId || `c:preset:${p.id}`,
        title: p.name,
        icon: p.icon || '🌐',
        isActive: false,
        onClick: vi.fn()
      })),
      {
        id: 'c:link:custom-link-1',
        title: 'My Portfolio',
        icon: '🌐',
        isActive: true,
        onClick: vi.fn()
      }
    ]

    render(
      <OmniboxBar
        {...defaultOmniboxProps}
        activeProjectName="Freelancer-Workspace"
        activeProjectId="proj-1"
        allProjects={[mockProject]}
        cardTabs={cardTabs}
        activeMode="card"
        tabs={[]}
      />
    )

    // All Option 3 items
    expect(screen.getByText('Slack')).toBeTruthy()
    expect(screen.getByText('Microsoft Teams')).toBeTruthy()
    expect(screen.getByText('WhatsApp')).toBeTruthy()
    expect(screen.getByText('Claude')).toBeTruthy()
    expect(screen.getByText('ChatGPT')).toBeTruthy()
    expect(screen.getByText('Perplexity')).toBeTruthy()
    expect(screen.getByText('GitHub')).toBeTruthy()
    expect(screen.getByText('Notion')).toBeTruthy()
    expect(screen.getByText('Linear')).toBeTruthy()

    // Custom user added website
    expect(screen.getByText('My Portfolio')).toBeTruthy()
  })

  it('OmniboxBar: renders Option 0 (Minimal) without default presets but preserves custom website tabs', () => {
    const baseItems = getBaseLayoutItems('none')

    const cardTabs: ProjectCardTabItem[] = [
      { id: 'dashboard', title: 'Dashboard', icon: '▦', isActive: true, onClick: vi.fn() },
      { id: 'ai', title: 'Talk to Project AI', icon: '🤖', isActive: false, onClick: vi.fn() },
      ...baseItems.map((p) => ({
        id: p.appId || `c:preset:${p.id}`,
        title: p.name,
        icon: p.icon || '🌐',
        isActive: false,
        onClick: vi.fn()
      })),
      {
        id: 'c:link:custom-link-1',
        title: 'My Portfolio',
        icon: '🌐',
        isActive: false,
        onClick: vi.fn()
      }
    ]

    render(
      <OmniboxBar
        {...defaultOmniboxProps}
        activeProjectName="Freelancer-Workspace"
        activeProjectId="proj-1"
        allProjects={[mockProject]}
        cardTabs={cardTabs}
        activeMode="card"
        tabs={[]}
      />
    )

    // Dashboard & AI & Custom Link
    expect(screen.getByText('Dashboard')).toBeTruthy()
    expect(screen.getByText('Talk to Project AI')).toBeTruthy()
    expect(screen.getByText('My Portfolio')).toBeTruthy()

    // No default apps
    expect(screen.queryByText('Slack')).toBeNull()
    expect(screen.queryByText('Microsoft Teams')).toBeNull()
    expect(screen.queryByText('WhatsApp')).toBeNull()
    expect(screen.queryByText('Claude')).toBeNull()
    expect(screen.queryByText('ChatGPT')).toBeNull()
  })
})
