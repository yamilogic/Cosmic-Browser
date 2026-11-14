// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'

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
})
