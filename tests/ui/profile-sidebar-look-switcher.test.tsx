// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ProfileSidebar } from '../../src/renderer/src/components/ProfileSidebar'
import { OmniboxBar } from '../../src/renderer/src/components/browser/OmniboxBar'

describe('ProfileSidebar & Bookmarks Bar Look Switcher', () => {
  const defaultProps = {
    profiles: [],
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
    onAddPlatform: vi.fn(),
    showLookSwitcher: true
  }

  const defaultOmniboxProps = {
    currentUrl: 'https://example.com',
    activeCompany: { id: 'c1', name: 'Acme', createdAt: '', updatedAt: '' },
    companies: [],
    activeProfile: null,
    profiles: [],
    onNavigate: vi.fn(),
    onGoBack: vi.fn(),
    onGoForward: vi.fn(),
    onReload: vi.fn(),
    onSelectCompany: vi.fn(),
    onCreateCompany: vi.fn(async () => {}),
    onSelectProfile: vi.fn(),
    onToggleRightSidebar: vi.fn(),
    onToggleFullScreen: vi.fn(),
    onOpenObservability: vi.fn(),
    onToggleSidebar: vi.fn()
  }

  it('confirms 4-pill look switcher is cleanly removed from ProfileSidebar', () => {
    const onLookChange = vi.fn()
    const { container } = render(
      <ProfileSidebar
        {...defaultProps}
        sidebarLook="ancient"
        onLookChange={onLookChange}
      />
    )

    const switcher = container.querySelector('.sidebar-looks-switcher')
    expect(switcher).toBeNull()
  })

  it('renders look dropdown in Bookmarks Bar and invokes onSelectLook on click', () => {
    const onSelectLook = vi.fn()
    const { container } = render(
      <OmniboxBar
        {...defaultOmniboxProps}
        showLookSwitcher={true}
        sidebarLook="new-cosmic"
        onSelectLook={onSelectLook}
      />
    )

    const dropdownContainer = container.querySelector('.cosmic-look-dropdown-container')
    expect(dropdownContainer).not.toBeNull()

    const triggerBtn = dropdownContainer?.querySelector('.cosmic-look-dropdown-btn')
    expect(triggerBtn?.textContent).toContain('Cosmic')

    // Click trigger to open menu
    fireEvent.click(triggerBtn!)

    const menu = container.querySelector('.cosmic-look-dropdown-menu')
    expect(menu).not.toBeNull()

    const items = menu?.querySelectorAll('.cosmic-look-dropdown-item')
    expect(items?.length).toBe(2)

    expect(items?.[0]?.textContent).toContain('Basic')
    expect(items?.[1]?.textContent).toContain('Cosmic')

    // Select Basic
    fireEvent.click(items![0])
    expect(onSelectLook).toHaveBeenCalledWith('basic')
  })

  it('hides look dropdown in Bookmarks Bar when showLookSwitcher is false', () => {
    const onSelectLook = vi.fn()
    const { container } = render(
      <OmniboxBar
        {...defaultOmniboxProps}
        showLookSwitcher={false}
        sidebarLook="new-cosmic"
        onSelectLook={onSelectLook}
      />
    )

    const dropdownContainer = container.querySelector('.cosmic-look-dropdown-container')
    expect(dropdownContainer).toBeNull()
  })

  it('renders Google email input when showGoogleEmailInputInSidebar is true in Minimal look', () => {
    const { container } = render(
      <ProfileSidebar
        {...defaultProps}
        sidebarLook="minimal"
        showGoogleEmailInputInSidebar={true}
      />
    )

    const emailInput = container.querySelector('#google-email')
    expect(emailInput).not.toBeNull()

    const submitBtn = container.querySelector('button[aria-label="Continue with Google"]')
    expect(submitBtn).not.toBeNull()
  })

  it('renders Google email input when showGoogleEmailInputInSidebar is true in Basic look', () => {
    const { container } = render(
      <ProfileSidebar
        {...defaultProps}
        sidebarLook="basic"
        showGoogleEmailInputInSidebar={true}
      />
    )

    const emailInput = container.querySelector('#google-email')
    expect(emailInput).not.toBeNull()

    const submitBtn = container.querySelector('button[aria-label="Continue with Google"]')
    expect(submitBtn).not.toBeNull()
  })

  it('hides Google email input when showGoogleEmailInputInSidebar is false in Basic look', () => {
    const { container } = render(
      <ProfileSidebar
        {...defaultProps}
        sidebarLook="basic"
        showGoogleEmailInputInSidebar={false}
      />
    )

    const emailInput = container.querySelector('#google-email')
    expect(emailInput).toBeNull()
  })

  it('hides cosmic-nav-selectors dropdown and quick nav buttons in Minimal look', () => {
    const { container } = render(
      <ProfileSidebar
        {...defaultProps}
        sidebarLook="minimal"
        showSidebarProfileNavButton={true}
        showSidebarDashboardNavButton={true}
      />
    )

    // The All Projects / level-1 dropdown container is hidden
    const dropdown = container.querySelector('.cosmic-nav-selectors')
    expect(dropdown).toBeNull()

    // Quick nav buttons (All Profiles / Full Dashboard) are hidden
    const quickNav = container.querySelector('.cosmic-quick-nav-buttons')
    expect(quickNav).toBeNull()
  })

  it('hides cosmic-nav-selectors dropdown and quick nav buttons in Basic look', () => {
    const { container } = render(
      <ProfileSidebar
        {...defaultProps}
        sidebarLook="basic"
        showSidebarProfileNavButton={true}
        showSidebarDashboardNavButton={true}
      />
    )

    // The All Projects / level-1 dropdown container is hidden
    const dropdown = container.querySelector('.cosmic-nav-selectors')
    expect(dropdown).toBeNull()

    // Quick nav buttons (All Profiles / Full Dashboard) are hidden
    const quickNav = container.querySelector('.cosmic-quick-nav-buttons')
    expect(quickNav).toBeNull()
  })

  it('renders ProfileSidebar in Ancient look cleanly without crashing', () => {
    const { container } = render(
      <ProfileSidebar
        {...defaultProps}
        sidebarLook="ancient"
      />
    )

    const sidebar = container.querySelector('.sidebar')
    expect(sidebar).not.toBeNull()
  })

  it('renders bookmarks inside .cosmic-bookmarks-scroll container', () => {
    const { container } = render(
      <OmniboxBar
        {...defaultOmniboxProps}
        pinnedProjects={[{ id: 'proj-1', name: 'Test Pinned Card' } as any]}
      />
    )

    const scrollContainer = container.querySelector('.cosmic-bookmarks-bar .cosmic-bookmarks-scroll')
    expect(scrollContainer).not.toBeNull()

    const bookmarkItems = scrollContainer?.querySelectorAll('.cosmic-bookmark-item')
    expect(bookmarkItems?.length).toBeGreaterThan(0)
  })

  it('invokes onNewTab when clicking the + new tab button', () => {
    const onNewTab = vi.fn()
    const { container } = render(
      <OmniboxBar
        {...defaultOmniboxProps}
        onNewTab={onNewTab}
      />
    )

    const newTabBtn = container.querySelector('.cosmic-tab-new')
    expect(newTabBtn).not.toBeNull()

    fireEvent.click(newTabBtn!)
    expect(onNewTab).toHaveBeenCalledTimes(1)
  })

  it('synchronizes omnibox input with real-time currentUrl', () => {
    const { container, rerender } = render(
      <OmniboxBar
        {...defaultOmniboxProps}
        currentUrl="https://app.slack.com/client/T12345"
      />
    )

    const input = container.querySelector('.cosmic-omnibox-input') as HTMLInputElement
    expect(input.value).toBe('https://app.slack.com/client/T12345')

    rerender(
      <OmniboxBar
        {...defaultOmniboxProps}
        currentUrl="cosmic://xomni/Ashutosh-testing"
      />
    )
    expect(input.value).toBe('cosmic://xomni/Ashutosh-testing')
  })

  it('routes internal keywords (slack, xomni, dashboard) to cosmic:// URLs on enter', () => {
    const onNavigate = vi.fn()
    const { container } = render(
      <OmniboxBar
        {...defaultOmniboxProps}
        onNavigate={onNavigate}
      />
    )

    const input = container.querySelector('.cosmic-omnibox-input') as HTMLInputElement
    expect(input).not.toBeNull()

    // Test typing 'slack'
    fireEvent.change(input, { target: { value: 'slack' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onNavigate).toHaveBeenCalledWith('cosmic://slack')

    // Test typing 'xomni'
    fireEvent.change(input, { target: { value: 'xomni' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onNavigate).toHaveBeenCalledWith('cosmic://xomni')

    // Test typing 'dashboard'
    fireEvent.change(input, { target: { value: 'dashboard' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onNavigate).toHaveBeenCalledWith('cosmic://dashboard')
  })

  it('restricts bookmarks look switcher dropdown strictly to Basic and Cosmic (hiding Minimal and Ancient)', () => {
    const onSelectLook = vi.fn()
    const { container } = render(
      <OmniboxBar
        {...defaultOmniboxProps}
        showLookSwitcher={true}
        sidebarLook="basic"
        onSelectLook={onSelectLook}
      />
    )

    const triggerBtn = container.querySelector('.cosmic-look-dropdown-btn')
    fireEvent.click(triggerBtn!)

    const items = container.querySelectorAll('.cosmic-look-dropdown-item')
    expect(items.length).toBe(2)

    const ancientItem = Array.from(items).find((it) => it.textContent?.includes('Ancient'))
    expect(ancientItem).toBeUndefined()

    const minimalItem = Array.from(items).find((it) => it.textContent?.includes('Minimal'))
    expect(minimalItem).toBeUndefined()

    const cosmicItem = Array.from(items).find((it) => it.textContent?.includes('Cosmic'))
    expect(cosmicItem).not.toBeUndefined()
    fireEvent.click(cosmicItem!)
    expect(onSelectLook).toHaveBeenCalledWith('new-cosmic')
  })
})
