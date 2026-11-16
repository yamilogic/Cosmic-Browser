import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { ScopeAvatarMenu } from './ScopeAvatarMenu'
import { ChromiumColonMenu } from './ChromiumColonMenu'
import { SidebarPanelIcon } from '../SidebarPanelIcon'
import type { Company } from '../../../../shared/company-contract'
import type { Profile } from '../../../../shared/types'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { useDashboardStore, type SplitViewMode } from '../../hooks/useDashboard'
import { useReportTopbarMenuOpen } from '../../lib/topbar-menu-store'

export function SplitModeIcon({ mode }: { mode: 'normal' | 'split' | 'agent' }): React.JSX.Element {
  if (mode === 'split') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" style={{ flexShrink: 0 }}>
        <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" />
        <line x1="8" y1="2" x2="8" y2="14" stroke="currentColor" strokeDasharray="1 1" />
        <circle cx="11" cy="8" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    )
  }
  if (mode === 'agent') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" style={{ flexShrink: 0 }}>
        <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" />
        <rect x="8" y="3" width="5" height="10" rx="1" fill="currentColor" stroke="none" opacity="0.85" />
      </svg>
    )
  }
  // 'normal'
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" style={{ flexShrink: 0 }}>
      <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" />
      <rect x="3" y="3" width="5" height="10" rx="1" fill="currentColor" stroke="none" opacity="0.85" />
    </svg>
  )
}

export interface BrowserTab {
  id: string
  title: string
  url: string
}

export interface ProjectCardTabItem {
  id: string
  title: string
  icon: string
  isActive?: boolean
  onClick: () => void
}

interface OmniboxBarProps {
  currentUrl: string
  activeCompany: Company | null
  companies: Company[]
  activeProfile: Profile | null
  profiles: Profile[]
  tabs?: BrowserTab[]
  activeTabId?: string
  activeProjectName?: string | null
  activeProjectId?: string | null
  allProjects?: DashboardProject[]
  onSelectProject?: (projectId: string) => void
  cardTabs?: ProjectCardTabItem[]
  cardSettingsTab?: ProjectCardTabItem | null
  showAddWebsiteToCard?: boolean
  activeMode?: 'card' | 'browser'
  sidebarCollapsed?: boolean
  onToggleSidebar?: () => void
  onAddWebsiteToCard?: () => void
  onSelectTab?: (id: string) => void
  onCloseTab?: (id: string) => void
  onNewTab?: () => void
  onNavigate: (url: string) => void
  onGoBack: () => void
  onGoForward: () => void
  onReload: () => void
  onSelectCompany: (company: Company) => void
  onCreateCompany: (name: string) => Promise<void>
  onSelectProfile: (profile: Profile | null) => void
  onToggleRightSidebar?: () => void
  rightSidebarOpen?: boolean
  onToggleFullScreen: () => void
  onOpenObservability: () => void
  onOpenAddProfile?: () => void
  onOpenSettings?: () => void
  isFullScreen?: boolean
  sidebarLook?: 'minimal' | 'ancient' | 'new-cosmic' | 'basic'
  showLookSwitcher?: boolean
  onSelectLook?: (look: 'minimal' | 'ancient' | 'new-cosmic' | 'basic') => void
  sidebarButtons?: {
    addWebsite?: boolean
    newProject?: boolean
    newProfile?: boolean
    observer?: boolean
    profilesHub?: boolean
  }
  pinnedProjects?: DashboardProject[]
  onSelectPinnedProject?: (projectId: string) => void
  onAddPlatform?: () => void
  onNewProject?: () => void
  onObserver?: () => void
  onOpenProfilesHub?: () => void
  showProjectCards?: boolean
  onRenameProject?: (projectId: string, newName: string) => Promise<void>
  splitMode?: SplitViewMode
  onCycleSplitMode?: () => void
  splitAvailable?: boolean
  isSocialChat?: boolean
}

export const OmniboxBar: React.FC<OmniboxBarProps> = ({
  currentUrl,
  activeCompany,
  companies,
  activeProfile,
  profiles,
  tabs = [{ id: 'tab_home', title: 'New Tab', url: '' }],
  activeTabId = 'tab_home',
  activeProjectName,
  activeProjectId,
  allProjects = [],
  onSelectProject,
  cardTabs,
  cardSettingsTab,
  showAddWebsiteToCard = false,
  activeMode = 'card',
  sidebarCollapsed = false,
  onToggleSidebar,
  onAddWebsiteToCard,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onNavigate,
  onGoBack,
  onGoForward,
  onReload,
  onSelectCompany,
  onCreateCompany,
  onSelectProfile,
  onToggleRightSidebar,
  rightSidebarOpen = false,
  onToggleFullScreen: _onToggleFullScreen,
  onOpenObservability,
  onOpenAddProfile,
  onOpenSettings,
  sidebarLook = 'basic',
  showLookSwitcher = false,
  onSelectLook,
  pinnedProjects = [],
  onSelectPinnedProject,
  sidebarButtons,
  onAddPlatform,
  onNewProject,
  onObserver,
  onOpenProfilesHub,
  showProjectCards = true,
  onRenameProject,
  splitMode: propSplitMode,
  onCycleSplitMode,
  splitAvailable,
  isSocialChat
}) => {
  const storeSplitMode = useDashboardStore((s) => s.splitMode)
  const storeCycleSplitMode = useDashboardStore((s) => s.cycleSplitMode)
  const effectiveSplitMode = propSplitMode ?? storeSplitMode
  const effectiveCycleSplit = onCycleSplitMode ?? storeCycleSplitMode
  const effectiveSplitAvailable =
    activeMode === 'card'
      ? (splitAvailable ?? Boolean(activeProjectId))
      : Boolean(splitAvailable)

  const [inputValue, setInputValue] = useState(currentUrl || '')
  const [lookDropdownOpen, setLookDropdownOpen] = useState(false)
  const lookDropdownRef = useRef<HTMLDivElement>(null)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)
  const profileDropdownRef = useRef<HTMLDivElement>(null)
  const [cardDropdownOpen, setCardDropdownOpen] = useState(false)
  const cardDropdownRef = useRef<HTMLDivElement>(null)
  useReportTopbarMenuOpen(lookDropdownOpen || profileDropdownOpen || cardDropdownOpen) // hides the native view under menus

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent): void => {
      if (lookDropdownRef.current && !lookDropdownRef.current.contains(e.target as Node)) {
        setLookDropdownOpen(false)
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false)
      }
      if (cardDropdownRef.current && !cardDropdownRef.current.contains(e.target as Node)) {
        setCardDropdownOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setLookDropdownOpen(false)
        setProfileDropdownOpen(false)
        setCardDropdownOpen(false)
      }
    }
    if (lookDropdownOpen || profileDropdownOpen || cardDropdownOpen) {
      document.addEventListener('mousedown', handleOutsideClick)
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [lookDropdownOpen, profileDropdownOpen, cardDropdownOpen])

  // Filter projects by activeProfile if activeProfile is selected
  const availableProjects = useMemo(() => {
    if (!allProjects || allProjects.length === 0) return []
    if (!activeProfile) return allProjects
    return allProjects.filter((p) => !p.profileId || p.profileId === activeProfile.id)
  }, [allProjects, activeProfile])

  useEffect(() => {
    setInputValue(currentUrl || '')
  }, [currentUrl])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      const trimmed = inputValue.trim()
      if (!trimmed) return

      let targetUrl = trimmed
      const lower = trimmed.toLowerCase()
      const internalKeywords = [
        'dashboard',
        'xomni',
        'agent',
        'ai',
        'slack',
        'teams',
        'whatsapp',
        'settings',
        'newtab',
        'profiles',
        'observability'
      ]

      if (trimmed.startsWith('cosmic://')) {
        targetUrl = trimmed
      } else if (internalKeywords.includes(lower)) {
        targetUrl = `cosmic://${lower}`
      } else {
        const isUrl =
          /^https?:\/\//i.test(trimmed) ||
          /^localhost(:[0-9]+)?/i.test(trimmed) ||
          /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/i.test(trimmed)

        if (isUrl) {
          if (!/^https?:\/\//i.test(trimmed)) {
            targetUrl = `https://${trimmed}`
          }
        } else {
          targetUrl = `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`
        }
      }

      onNavigate(targetUrl)
    }
  }

  const handleTabsWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY !== 0) {
      e.currentTarget.scrollLeft += e.deltaY
    }
  }, [])

  const tabsScrollRef = useRef<HTMLDivElement>(null)
  const prevTabsCount = useRef(tabs.length)

  // Auto-scroll when new tabs are added so the new tab and the '+' button remain in view
  useEffect(() => {
    if (tabs.length > prevTabsCount.current) {
      if (tabsScrollRef.current && typeof tabsScrollRef.current.scrollTo === 'function') {
        tabsScrollRef.current.scrollTo({
          left: tabsScrollRef.current.scrollWidth,
          behavior: 'smooth'
        })
      }
    }
    prevTabsCount.current = tabs.length
  }, [tabs.length])

  // Scroll active tab into view if it was scrolled off
  useEffect(() => {
    if (!tabsScrollRef.current || !activeTabId) return
    const activeEl = tabsScrollRef.current.querySelector<HTMLElement>('.cosmic-tab.is-active')
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
    }
  }, [activeTabId])

  return (
    <header className="cosmic-topbar" aria-label="Browser navigation and tabs">
      {/* Row 1: Chrome Tab Strip (Card Workspaces + Standard Browser Tabs + Card Settings + New Tab) */}
      <div className="cosmic-tab-strip" role="tablist">
        {/* Top Navbar Selectors: 1. Profile Dropdown, 2. Respective Project Card Dropdown */}
        <div className="cosmic-navbar-selectors-group">
          {/* 1. Profile Selector Dropdown */}
          <div className="cosmic-navbar-selector-container" ref={profileDropdownRef}>
            <button
              type="button"
              className={`cosmic-navbar-selector-btn cosmic-profile-selector-btn ${activeProfile ? 'is-active' : ''}`}
              onClick={() => {
                setProfileDropdownOpen((prev) => !prev)
                setCardDropdownOpen(false)
              }}
              title="Filter by Profile"
              aria-label="Profile selector"
              aria-expanded={profileDropdownOpen}
            >
              <span className="cosmic-navbar-selector-icon">👤</span>
              <span className="cosmic-navbar-selector-label">
                {activeProfile ? (activeProfile.customName || activeProfile.displayName) : 'All Profiles'}
              </span>
              <span className="cosmic-navbar-selector-arrow">▾</span>
            </button>

            {profileDropdownOpen && (
              <div className="cosmic-navbar-dropdown-menu" role="menu">
                {activeCompany && (
                  <div className="cosmic-navbar-dropdown-header">
                    <span className="cosmic-navbar-company-badge">🏢 {activeCompany.name}</span>
                  </div>
                )}
                <button
                  type="button"
                  className={`cosmic-navbar-dropdown-item ${!activeProfile ? 'is-selected' : ''}`}
                  onClick={() => {
                    onSelectProfile(null)
                    setProfileDropdownOpen(false)
                  }}
                  role="menuitem"
                >
                  <span>▦ All Profiles</span>
                  {!activeProfile && <span className="cosmic-navbar-check">✓</span>}
                </button>
                {profiles
                  .filter((p) => p.id !== 'global-account-profile')
                  .map((p) => {
                    const label = p.customName || p.displayName
                    const isSelected = activeProfile?.id === p.id
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`cosmic-navbar-dropdown-item ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => {
                          onSelectProfile(p)
                          setProfileDropdownOpen(false)
                        }}
                        role="menuitem"
                      >
                        <span>👤 {label}</span>
                        {isSelected && <span className="cosmic-navbar-check">✓</span>}
                      </button>
                    )
                  })}
              </div>
            )}
          </div>

          {/* 2. Project Card Selector Dropdown */}
          <div className="cosmic-navbar-selector-container" ref={cardDropdownRef}>
            <button
              type="button"
              className={`cosmic-navbar-selector-btn cosmic-card-selector-btn ${activeProjectName ? 'has-card' : ''}`}
              onClick={() => {
                setCardDropdownOpen((prev) => !prev)
                setProfileDropdownOpen(false)
              }}
              title={activeProjectName ? `Active Card: ${activeProjectName}` : 'Select Project Card'}
              aria-label="Project card selector"
              aria-expanded={cardDropdownOpen}
            >
              <span className="cosmic-navbar-selector-icon">📁</span>
              <span className="cosmic-navbar-selector-label">
                {activeProjectName || 'Select Card'}
              </span>
              <span className="cosmic-navbar-selector-arrow">▾</span>
            </button>

            {cardDropdownOpen && (
              <div className="cosmic-navbar-dropdown-menu" role="menu">
                <div className="cosmic-navbar-dropdown-header">
                  <span className="cosmic-navbar-header-title">Freelancer Project Cards</span>
                </div>
                {availableProjects.length === 0 ? (
                  <div className="cosmic-navbar-dropdown-empty">
                    No project cards available
                  </div>
                ) : (
                  availableProjects.map((p) => {
                    const isSelected = activeProjectId === p.id
                    const name = p.name || p.teamName || 'Project'
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`cosmic-navbar-dropdown-item ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => {
                          onSelectProject?.(p.id)
                          setCardDropdownOpen(false)
                        }}
                        role="menuitem"
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>📁</span>
                          <span style={{ fontWeight: 600 }}>{name}</span>
                          {p.clientName && (
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                              [{p.clientName}]
                            </span>
                          )}
                        </span>
                        {isSelected && <span className="cosmic-navbar-check">✓</span>}
                      </button>
                    )
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Tabs Container with Chrome/Brave-style flex shrinking & wheel scroll */}
        <div className="cosmic-tabs-scroll-area" ref={tabsScrollRef} onWheel={handleTabsWheel}>

          {/* If an active project is selected, project its inner workspace sections as tabs */}
          {cardTabs && cardTabs.length > 0 && (
            <>
              {cardTabs.map((ct) => {
                const isCtActive = activeMode === 'card' && Boolean(ct.isActive)
                return (
                  <div
                    key={ct.id}
                    role="tab"
                    aria-selected={isCtActive}
                    className={`cosmic-tab is-card-tab ${isCtActive ? 'is-active' : ''}`}
                    onClick={ct.onClick}
                    title={ct.title}
                  >
                    <span className="cosmic-tab-favicon">{ct.icon}</span>
                    <span className="cosmic-tab-title">{ct.title}</span>
                  </div>
                )
              })}

              <div className="cosmic-tab-divider" aria-hidden />
            </>
          )}

          {/* Standard Browser Tabs */}
          {tabs.map((tab) => {
            const isActive = activeMode === 'browser' && tab.id === activeTabId
            return (
              <div
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                className={`cosmic-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => onSelectTab?.(tab.id)}
              >
                <span className="cosmic-tab-favicon">
                  {tab.url.includes('claude') ? '🤖' : tab.url.includes('whatsapp') ? '🟢' : '🌐'}
                </span>
                <span className="cosmic-tab-title">{tab.title || 'New Tab'}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    className="cosmic-tab-close"
                    onClick={(e) => {
                      e.stopPropagation()
                      onCloseTab?.(tab.id)
                    }}
                    title="Close tab"
                  >
                    ×
                  </button>
                )}
              </div>
            )
          })}

          {/* Optional Add Website button (Default Hidden, shown only if explicitly enabled) */}
          {showAddWebsiteToCard && onAddWebsiteToCard && (
            <button
              type="button"
              className="cosmic-tab-add-website"
              onClick={onAddWebsiteToCard}
              title="Attach website / web tool to this project card"
            >
              <span>+</span>
              <span>Add Website</span>
            </button>
          )}

          {/* New Tab Button */}
          <button
            type="button"
            className="cosmic-tab-new"
            onClick={onNewTab}
            title="New tab"
            aria-label="Open new tab"
          >
            +
          </button>
        </div>

        {/* Draggable spacer pushing window controls and pinned settings to the right */}
        <div className="cosmic-tab-strip-spacer" aria-hidden />

        {/* Permanently Locked Right Controls Container: Card Settings Tab + Window Controls */}
        <div className="cosmic-tabs-locked-controls">
          {/* Card Settings Tab (Locked at the very end, right before window controls) */}
          {cardSettingsTab && (
            <div
              role="tab"
              aria-selected={activeMode === 'card' && Boolean(cardSettingsTab.isActive)}
              className={`cosmic-tab is-card-tab cosmic-tab-pinned-settings ${activeMode === 'card' && Boolean(cardSettingsTab.isActive) ? 'is-active' : ''}`}
              onClick={cardSettingsTab.onClick}
              title={cardSettingsTab.title}
            >
              <span className="cosmic-tab-favicon">{cardSettingsTab.icon}</span>
              <span className="cosmic-tab-title">{cardSettingsTab.title}</span>
            </div>
          )}

          {/* Chrome-Style Window Controls (Minimize, Maximize, Close) */}
          <div className="cosmic-window-controls" role="group" aria-label="Window controls">
            <button
              type="button"
              className="cosmic-win-btn cosmic-win-minimize"
              onClick={() => window.api?.windowControls?.minimize?.()}
              title="Minimize"
              aria-label="Minimize window"
            >
              <svg width="10" height="1" viewBox="0 0 10 1">
                <rect width="10" height="1" fill="currentColor" />
              </svg>
            </button>
            <button
              type="button"
              className="cosmic-win-btn cosmic-win-maximize"
              onClick={() => window.api?.windowControls?.maximize?.()}
              title="Maximize"
              aria-label="Maximize window"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor">
                <rect x="0.5" y="0.5" width="9" height="9" strokeWidth="1" />
              </svg>
            </button>
            <button
              type="button"
              className="cosmic-win-btn cosmic-win-close"
              onClick={() => window.api?.windowControls?.close?.()}
              title="Close"
              aria-label="Close window"
            >
              <svg width="10" height="10" viewBox="0 0 10 10">
                <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Omnibox Navigation Row (Back/Forward/Reload + URL Bar + Actions + Profile Avatar) */}
      <div className="cosmic-nav-row">
        {/* Navigation Buttons */}
        <div className="cosmic-nav-controls">
          <button
            type="button"
            onClick={onGoBack}
            className="cosmic-nav-btn"
            title="Click to go back"
            aria-label="Back"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onGoForward}
            className="cosmic-nav-btn"
            title="Click to go forward"
            aria-label="Forward"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onReload}
            className="cosmic-nav-btn"
            title="Reload this page"
            aria-label="Reload"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </button>
        </div>

        {/* Smart Omnibox URL / Google Search Bar */}
        <div className="cosmic-omnibox-wrapper">
          <svg
            className="cosmic-omnibox-icon"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder="Search Google or enter URL (e.g. claude.ai)..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            className="cosmic-omnibox-input"
            aria-label="Address and search bar"
          />
          {inputValue && (
            <button
              type="button"
              onClick={() => {
                setInputValue('')
                onNavigate('')
              }}
              className="cosmic-omnibox-clear"
              title="Clear input"
            >
              Clear
            </button>
          )}
        </div>

        {/* Right Actions: Observability + API Drawer + Circular Profile Avatar Menu */}
        <div className="cosmic-nav-actions">
          <button
            type="button"
            onClick={onOpenObservability}
            className="cosmic-nav-btn"
            title="Company Scrape Observability"
            aria-label="Observability"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </button>

          <button
            type="button"
            onClick={onToggleRightSidebar}
            className="cosmic-nav-btn"
            title="Toggle API & Network Drawer"
            aria-label="Network API Monitor"
            style={{ color: '#A78BFA' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </button>

          {/* Chrome-Style Circular Profile Avatar Menu (Images 2 & 4 Parity) */}
          <ScopeAvatarMenu
            activeCompany={activeCompany}
            companies={companies}
            activeProfile={activeProfile}
            profiles={profiles}
            allProjects={allProjects}
            onSelectProject={onSelectProject}
            onSelectCompany={onSelectCompany}
            onCreateCompany={onCreateCompany}
            onSelectProfile={onSelectProfile}
            onOpenObservability={onOpenObservability}
            onOpenAddProfile={onOpenAddProfile}
            onOpenSettings={onOpenSettings}
            onAddPlatform={onAddPlatform}
            onNewProject={onNewProject}
            onObserver={onObserver}
            showProjectCards={showProjectCards}
            onRenameProject={onRenameProject}
            sidebarButtons={sidebarButtons}
            onOpenProfilesHub={onOpenProfilesHub}
          />

          {/* Chromium-Style 3-Colon (⋮) Menu (Images 2 & 4 Parity) */}
          <ChromiumColonMenu
            sidebarButtons={sidebarButtons}
            onAddPlatform={onAddPlatform}
            onNewProject={onNewProject}
            onObserver={onObserver}
            onNewTab={onNewTab}
            onOpenSettings={onOpenSettings}
            onToggleFullScreen={_onToggleFullScreen}
          />
        </div>
      </div>

      {/* Row 3: Bookmarks Bar */}
      <div className="cosmic-bookmarks-bar" aria-label="Bookmarks bar">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className={`cosmic-bookmark-toggle-btn ${sidebarCollapsed ? 'is-collapsed' : 'is-expanded'}`}
            title={sidebarCollapsed ? 'Show sidebar (Ctrl+B)' : 'Hide sidebar (Ctrl+B)'}
            aria-label={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
          >
            <SidebarPanelIcon collapsed={sidebarCollapsed} />
          </button>
        )}
        {showLookSwitcher && onSelectLook && (
          <div className="cosmic-look-dropdown-container" ref={lookDropdownRef}>
            <button
              type="button"
              onClick={() => setLookDropdownOpen(!lookDropdownOpen)}
              className="cosmic-look-dropdown-btn"
              title="Switch Sidebar View Look (Basic, Cosmic)"
              aria-label="Switch sidebar look"
              aria-expanded={lookDropdownOpen}
            >
              <span className="cosmic-look-arrow">▾</span>
              <span className="cosmic-look-label">
                {sidebarLook === 'new-cosmic' ? 'Cosmic' : sidebarLook.charAt(0).toUpperCase() + sidebarLook.slice(1)}
              </span>
            </button>
            {lookDropdownOpen && (
              <div className="cosmic-look-dropdown-menu" role="menu">
                {(['basic', 'new-cosmic'] as const).map((lk) => {
                  const label = lk === 'new-cosmic' ? 'Cosmic' : lk.charAt(0).toUpperCase() + lk.slice(1)
                  return (
                    <button
                      key={lk}
                      type="button"
                      className={`cosmic-look-dropdown-item ${sidebarLook === lk ? 'is-active' : ''}`}
                      onClick={() => {
                        onSelectLook(lk)
                        setLookDropdownOpen(false)
                      }}
                      role="menuitem"
                    >
                      <span>{label}</span>
                      {sidebarLook === lk && <span className="cosmic-look-check">✓</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}
        <div className="cosmic-bookmarks-divider" />
        <div className="cosmic-bookmarks-scroll">
          {pinnedProjects && pinnedProjects.length > 0 ? (
            pinnedProjects.map((proj) => {
              const isActive = activeProjectId === proj.id
              const name = proj.name || proj.teamName || 'Project'
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onSelectPinnedProject?.(proj.id)}
                  className={`cosmic-bookmark-item cosmic-bookmark-project-card ${isActive ? 'is-active' : ''}`}
                  title={`Open ${name} workspace`}
                >
                  <span className="cosmic-bookmark-proj-icon">📁</span>
                  <span className="cosmic-bookmark-proj-name">{name}</span>
                </button>
              )
            })
          ) : (
            <span
              className="cosmic-bookmarks-empty-hint"
              style={{
                fontSize: '11px',
                color: '#64748b',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '0 4px',
                userSelect: 'none'
              }}
            >
              <span>📌</span>
              <span>Pin project cards from the sidebar to bookmark them here</span>
            </span>
          )}
        </div>

        {/* Right side of Bookmarks Bar: Split Mode Toggle & Right Sidebar Collapse Toggle */}
        <div className="cosmic-bookmarks-right-actions">
          <button
            type="button"
            onClick={effectiveCycleSplit}
            disabled={!effectiveSplitAvailable}
            className={`cosmic-bookmark-toggle-btn cosmic-bookmark-split-btn ${effectiveSplitMode !== 'normal' ? 'is-active' : ''}`}
            title={
              isSocialChat
                ? effectiveSplitMode === 'normal'
                  ? 'Mode 1: Dedicated Social Agent (100%) — Click for Split View'
                  : effectiveSplitMode === 'split'
                    ? 'Mode 2: Split View (Embed + Agent) — Click for Live Embed Only'
                    : 'Mode 3: Live Embed Only (100%) — Click for Dedicated Agent'
                : effectiveSplitMode === 'normal'
                  ? 'Mode 1: Normal (100% Platform) — Click for Split View'
                  : effectiveSplitMode === 'split'
                    ? 'Mode 2: Split View (Platform + Agent) — Click for Agent Only'
                    : 'Mode 3: Agent Only — Click for Normal View'
            }
            aria-label={
              isSocialChat
                ? `Split View: ${effectiveSplitMode} (Social Agent)`
                : `Split View: ${effectiveSplitMode}`
            }
          >
            <SplitModeIcon mode={effectiveSplitMode} />
            <span className="cosmic-split-label">Split</span>
          </button>
          {onToggleRightSidebar && (
            <button
              type="button"
              onClick={onToggleRightSidebar}
              className={`cosmic-bookmark-toggle-btn cosmic-bookmark-toggle-right ${rightSidebarOpen ? 'is-expanded' : 'is-collapsed'}`}
              title={rightSidebarOpen ? 'Collapse right sidebar to slim rail' : 'Expand right sidebar (Current Tab & Agent)'}
              aria-label={rightSidebarOpen ? 'Hide control sidebar' : 'Show control sidebar'}
            >
              <SidebarPanelIcon collapsed={!rightSidebarOpen} flip />
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
