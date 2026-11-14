// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { OmniboxBar, type ProjectCardTabItem } from '../../src/renderer/src/components/browser/OmniboxBar'

describe('Multi-Tab Creation & Browser Mode Isolation', () => {
  const baseProps = {
    activeCompany: null,
    companies: [],
    activeProfile: null,
    profiles: [],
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
        getSnapshot: vi.fn().mockResolvedValue({ projects: [], updatedAt: new Date().toISOString() })
      },
      profiles: {
        setEmbedVisible: vi.fn().mockResolvedValue(undefined),
        clearCardSlackEmbed: vi.fn().mockResolvedValue(undefined),
        activateCustomLink: vi.fn().mockResolvedValue(undefined),
        destroyCustomLink: vi.fn().mockResolvedValue(undefined)
      }
    } as any
  })

  afterEach(() => {
    cleanup()
  })

  it('renders tab strip with card tabs and standard browser tabs', () => {
    const handleNewTab = vi.fn()
    const handleSelectTab = vi.fn()
    const handleCloseTab = vi.fn()

    const cardTabs = [
      { id: 'dashboard', title: 'Dashboard', icon: '▦', isActive: false, onClick: vi.fn() },
      { id: 'slack', title: 'Slack', icon: '💬', isActive: false, onClick: vi.fn() }
    ]

    const browserTabs = [
      { id: 'tab_1', title: 'New Tab', url: '' },
      { id: 'tab_2', title: 'ChatGPT', url: 'https://chatgpt.com' },
      { id: 'tab_3', title: 'YouTube', url: 'https://youtube.com' }
    ]

    const { container } = render(
      <OmniboxBar
        {...baseProps}
        currentUrl="https://chatgpt.com"
        tabs={browserTabs}
        activeTabId="tab_2"
        activeMode="browser"
        activeProjectName="Ashutosh-testing"
        cardTabs={cardTabs}
        onNewTab={handleNewTab}
        onSelectTab={handleSelectTab}
        onCloseTab={handleCloseTab}
      />
    )

    const tabStrip = container.querySelector('.cosmic-tab-strip')
    expect(tabStrip).not.toBeNull()

    // Verify all browser tabs render in tab strip
    expect(tabStrip?.textContent).toContain('New Tab')
    expect(tabStrip?.textContent).toContain('ChatGPT')
    expect(tabStrip?.textContent).toContain('YouTube')

    // Verify card tabs render in tab strip
    expect(tabStrip?.textContent).toContain('Slack')
    expect(tabStrip?.textContent).toContain('Dashboard')

    // Verify clicking New Tab invokes callback
    const newTabButton = screen.getByLabelText('Open new tab')
    fireEvent.click(newTabButton)
    expect(handleNewTab).toHaveBeenCalledTimes(1)

    // Verify selecting a browser tab invokes callback
    const tabsInStrip = tabStrip?.querySelectorAll('.cosmic-tab') ?? []
    const youtubeTab = Array.from(tabsInStrip).find((el) => el.textContent?.includes('YouTube'))
    expect(youtubeTab).not.toBeUndefined()
    fireEvent.click(youtubeTab!)
    expect(handleSelectTab).toHaveBeenCalledWith('tab_3')

    // Verify activeMode browser marks active tab
    const chatgptTab = Array.from(tabsInStrip).find((el) => el.textContent?.includes('ChatGPT'))
    expect(chatgptTab?.classList.contains('is-active')).toBe(true)
    expect(chatgptTab?.getAttribute('aria-selected')).toBe('true')
  })

  it('allows creating multiple tabs and closing specific tabs', () => {
    const handleCloseTab = vi.fn()

    const browserTabs = [
      { id: 'tab_1', title: 'Tab 1', url: 'https://google.com' },
      { id: 'tab_2', title: 'Tab 2', url: 'https://github.com' }
    ]

    render(
      <OmniboxBar
        {...baseProps}
        currentUrl="https://google.com"
        tabs={browserTabs}
        activeTabId="tab_1"
        activeMode="browser"
        onCloseTab={handleCloseTab}
      />
    )

    // Find close buttons for tabs
    const closeButtons = screen.getAllByTitle('Close tab')
    expect(closeButtons.length).toBe(2)

    // Close the second tab
    fireEvent.click(closeButtons[1])
    expect(handleCloseTab).toHaveBeenCalledWith('tab_2')
  })

  it('renders settings tab locked at the very end after the spacer and after the + button', () => {
    const handleSettingsClick = vi.fn()
    const cardSettingsTab = {
      id: 'settings',
      title: 'Settings',
      icon: '⚙️',
      isActive: false,
      onClick: handleSettingsClick
    }

    const browserTabs = [
      { id: 'tab_1', title: 'Tab 1', url: 'https://google.com' },
      { id: 'tab_2', title: 'Tab 2', url: 'https://github.com' }
    ]

    const { container } = render(
      <OmniboxBar
        {...baseProps}
        currentUrl="https://google.com"
        tabs={browserTabs}
        activeTabId="tab_1"
        activeMode="browser"
        cardSettingsTab={cardSettingsTab}
        onNewTab={vi.fn()}
        onSelectTab={vi.fn()}
        onCloseTab={vi.fn()}
      />
    )

    const tabStrip = container.querySelector('.cosmic-tab-strip')
    expect(tabStrip).not.toBeNull()

    const newTabBtn = screen.getByLabelText('Open new tab')
    const spacer = container.querySelector('.cosmic-tab-strip-spacer')
    const settingsTab = container.querySelector('.cosmic-tab-pinned-settings')
    const winControls = container.querySelector('.cosmic-window-controls')

    expect(newTabBtn).not.toBeNull()
    expect(spacer).not.toBeNull()
    expect(settingsTab).not.toBeNull()
    expect(winControls).not.toBeNull()

    // Verify DOM order: newTabBtn precedes spacer, spacer precedes settingsTab, settingsTab precedes winControls
    expect(newTabBtn.compareDocumentPosition(spacer!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(spacer!.compareDocumentPosition(settingsTab!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(settingsTab!.compareDocumentPosition(winControls!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    // Verify clicking settings tab triggers callback
    fireEvent.click(settingsTab!)
    expect(handleSettingsClick).toHaveBeenCalledTimes(1)
  })

  it('renders Profile and Project Card selectors in top navbar and handles selection', () => {
    const handleSelectProfile = vi.fn()
    const handleSelectProject = vi.fn()

    const mockProfiles = [
      {
        id: 'prof-alpha',
        displayName: 'Alpha Profile',
        avatarColor: '#6366f1',
        createdAt: '',
        googleAuthStatus: 'not-signed-in' as const,
        muted: false,
        apps: {} as any,
        customLinks: []
      }
    ]

    const mockProjects = [
      {
        id: 'proj-1',
        name: 'Alpha Project 1',
        profileId: 'prof-alpha',
        clientName: 'Client-A',
        teamId: 'T1',
        appId: 'slack' as const,
        tokenSource: 'oauth' as const,
        monitors: [],
        createdAt: ''
      },
      {
        id: 'proj-2',
        name: 'Beta Project 2',
        profileId: 'prof-beta',
        clientName: 'Client-B',
        teamId: 'T2',
        appId: 'slack' as const,
        tokenSource: 'oauth' as const,
        monitors: [],
        createdAt: ''
      }
    ]

    const { getByLabelText, getByText } = render(
      <OmniboxBar
        {...baseProps}
        currentUrl="cosmic://dashboard"
        profiles={mockProfiles}
        activeProfile={null}
        allProjects={mockProjects}
        activeProjectName="Alpha Project 1"
        activeProjectId="proj-1"
        onSelectProfile={handleSelectProfile}
        onSelectProject={handleSelectProject}
      />
    )

    // 1. Profile selector renders in top navbar
    const profileBtn = getByLabelText('Profile selector')
    expect(profileBtn).toBeDefined()
    expect(profileBtn.textContent).toContain('All Profiles')

    // Click profile selector to open dropdown menu
    fireEvent.click(profileBtn)
    const profileOption = getByText(/Alpha Profile/)
    expect(profileOption).toBeDefined()
    fireEvent.click(profileOption)
    expect(handleSelectProfile).toHaveBeenCalledWith(mockProfiles[0])

    // 2. Project card selector renders in top navbar
    const cardBtn = getByLabelText('Project card selector')
    expect(cardBtn).toBeDefined()
    expect(cardBtn.textContent).toContain('Alpha Project 1')

    // Click card selector to open dropdown menu
    fireEvent.click(cardBtn)
    const cardOption = getByText(/Beta Project 2/)
    expect(cardOption).toBeDefined()
    fireEvent.click(cardOption)
    expect(handleSelectProject).toHaveBeenCalledWith('proj-2')
  })

  it('renders dynamic tab strip with flex expansion, locked controls, and auto-scrolling', () => {
    const handleNewTab = vi.fn()
    const handleSelectTab = vi.fn()
    const initialTabs = [
      { id: 'tab_1', title: 'Tab 1', url: 'https://example.com' },
      { id: 'tab_2', title: 'Tab 2', url: 'https://github.com' }
    ]

    const cardSettingsTab: ProjectCardTabItem = {
      id: 'settings',
      title: 'Settings',
      icon: '⚙️',
      isActive: false,
      onClick: vi.fn()
    }

    const { container, rerender } = render(
      <OmniboxBar
        {...baseProps}
        currentUrl="https://example.com"
        tabs={initialTabs}
        activeTabId="tab_1"
        activeMode="browser"
        cardSettingsTab={cardSettingsTab}
        onNewTab={handleNewTab}
        onSelectTab={handleSelectTab}
        onCloseTab={vi.fn()}
      />
    )

    const scrollArea = container.querySelector('.cosmic-tabs-scroll-area') as HTMLElement
    expect(scrollArea).not.toBeNull()

    const newTabBtn = screen.getByLabelText('Open new tab')
    expect(newTabBtn).not.toBeNull()
    expect(scrollArea.contains(newTabBtn)).toBe(true)

    const lockedControls = container.querySelector('.cosmic-tabs-locked-controls')
    expect(lockedControls).not.toBeNull()
    // Locked controls must be outside the scroll area so they never get scrolled away
    expect(scrollArea.contains(lockedControls!)).toBe(false)

    // Mock scrollTo on scrollArea
    const scrollToMock = vi.fn()
    scrollArea.scrollTo = scrollToMock

    // Re-render with an added tab (simulating + click)
    const expandedTabs = [
      ...initialTabs,
      { id: 'tab_3', title: 'Tab 3', url: 'cosmic://newtab' }
    ]

    rerender(
      <OmniboxBar
        {...baseProps}
        currentUrl="cosmic://newtab"
        tabs={expandedTabs}
        activeTabId="tab_3"
        activeMode="browser"
        cardSettingsTab={cardSettingsTab}
        onNewTab={handleNewTab}
        onSelectTab={handleSelectTab}
        onCloseTab={vi.fn()}
      />
    )

    // Verify scrollTo was called to keep new tab and '+' in view
    expect(scrollToMock).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'smooth' })
    )

    // Verify new tab is in DOM inside scroll area
    expect(screen.getByText('Tab 3')).not.toBeNull()
  })
})
