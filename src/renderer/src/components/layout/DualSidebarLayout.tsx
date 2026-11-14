import React, { useState, useEffect } from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { Profile } from '../../../../shared/types'
import type { DashboardProject } from '../../../../shared/dashboard-contract'

interface DualSidebarLayoutProps {
  // Scope State
  activeCompany: Company | null
  companies: Company[]
  activeProfile: Profile | null
  profiles: Profile[]
  projects: DashboardProject[]
  activeProjectId: string | null
  isNewTab: boolean
  cosmicLevel1?: string

  // Actions
  onSelectCompany: (company: Company) => void
  onCreateCompany: (name: string) => Promise<void>
  onSelectProfile: (profile: Profile) => void
  onSelectLevel1?: (level1: string) => void
  onSelectProject: (projectId: string) => void
  onOpenNewTab: () => void
  onOpenCreateCard: () => void
  onOpenObservability: () => void
  onOpenApiDrawer: (tab?: 'apis' | 'logs' | 'auth') => void
  onOpenHub?: () => void
  onOpenSettings?: () => void
  dashboardSlot?: React.ReactNode
  recentWorkspaces?: Array<{ profileId: string; appId: any; teamId: string; name?: string }>
  onOpenWorkspace?: (profileId: string, appId: any, teamId: string) => void

  // Center Content
  topBar: React.ReactNode
  centerContent: React.ReactNode
}

export const DualSidebarLayout: React.FC<DualSidebarLayoutProps> = ({
  activeCompany,
  companies,
  activeProfile: _activeProfile,
  profiles,
  projects,
  activeProjectId,
  isNewTab,
  cosmicLevel1 = 'all',
  onSelectCompany,
  onCreateCompany,
  onSelectProfile: _onSelectProfile,
  onSelectLevel1,
  onSelectProject,
  onOpenNewTab,
  onOpenCreateCard,
  onOpenObservability,
  onOpenApiDrawer,
  onOpenHub,
  onOpenSettings,
  dashboardSlot,
  recentWorkspaces,
  onOpenWorkspace,
  topBar,
  centerContent
}) => {
  const [leftCollapsed, setLeftCollapsed] = useState(false)
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false)
  const [newCompanyName, setNewCompanyName] = useState('')
  const [isSubmittingCompany, setIsSubmittingCompany] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Listen to Ctrl+B for instant sidebar collapse/expand
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        setLeftCollapsed((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // All selectable profiles (excluding global account singleton)
  const selectableProfiles = profiles.filter((p) => p.id !== 'global-account-profile')

  // Filter projects by active scope (cosmicLevel1: 'all', 'global', or profileId)
  const scopedProjects = projects.filter((p) => {
    if (!cosmicLevel1 || cosmicLevel1 === 'all' || cosmicLevel1 === 'global') {
      return true
    }
    return p.profileId === cosmicLevel1
  })

  // Filter by live search query
  const query = searchQuery.trim().toLowerCase()
  const displayProjects = query
    ? scopedProjects.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          (p.clientName && p.clientName.toLowerCase().includes(query))
      )
    : scopedProjects

  // Categorize cards by type
  const freelanceCards = displayProjects.filter((p) => !p.cardType || p.cardType === 'freelance')
  const contentCards = displayProjects.filter((p) => p.cardType === 'content_creation')
  const scraperCards = displayProjects.filter((p) => p.cardType === 'knowledge_scraper')

  const handleAddCompanySubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!newCompanyName.trim()) return
    setIsSubmittingCompany(true)
    try {
      await onCreateCompany(newCompanyName.trim())
      setNewCompanyName('')
      setShowAddCompanyModal(false)
    } finally {
      setIsSubmittingCompany(false)
    }
  }

  return (
    <div className="cosmic-shell">
      {/* 1. Chrome Top Chrome (Tab Strip + Nav Row + Bookmarks Bar) */}
      {topBar}

      {/* 2. Main Workspace Body (Left Brave Sidebar + Center Viewport Stage) */}
      <div className="cosmic-body">
        {/* LEFT SIDEBAR: Scope & Card Navigator */}
        <aside
          className={`cosmic-sidebar-left ${leftCollapsed ? 'is-collapsed' : ''}`}
          aria-label="Cosmic Sidebar Navigator"
        >
          {/* Header: Company Switcher + Add Company Button + Collapse Toggle */}
          <div className="cosmic-sidebar-header">
            {!leftCollapsed ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                <span style={{ fontSize: '13px' }}>🏢</span>
                <select
                  value={activeCompany?.id || ''}
                  onChange={(e) => {
                    const found = companies.find((c) => c.id === e.target.value)
                    if (found) onSelectCompany(found)
                  }}
                  className="cosmic-company-select"
                  title="Switch Company Scope"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowAddCompanyModal(true)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#8C94A6',
                    cursor: 'pointer',
                    fontSize: '14px',
                    padding: '0 4px'
                  }}
                  title="Add Company (1 field)"
                >
                  +
                </button>
              </div>
            ) : (
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '6px',
                  background: '#FF5500',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '12px'
                }}
              >
                {(activeCompany?.name || 'C').charAt(0).toUpperCase()}
              </div>
            )}

            <button
              type="button"
              onClick={() => setLeftCollapsed(!leftCollapsed)}
              className="cosmic-nav-btn"
              title={leftCollapsed ? 'Expand Sidebar (Ctrl+B)' : 'Collapse Sidebar (Ctrl+B)'}
              aria-label="Toggle Sidebar"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d={leftCollapsed ? 'M13 5l7 7-7 7M5 5l7 7-7 7' : 'M11 19l-7-7 7-7m8 14l-7-7 7-7'}
                />
              </svg>
            </button>
          </div>

          {/* Quick Actions (Start Page, Observability, Hub) + Scope & Search */}
          <div className="cosmic-sidebar-nav">
            {/* Familiar Cosmic Scope Dropdown */}
            {!leftCollapsed && (
              <div className="cosmic-scope-selector-container">
                <select
                  id="cosmic-level1-select"
                  aria-label="Scope Selector"
                  value={cosmicLevel1}
                  onChange={(e) => onSelectLevel1?.(e.target.value)}
                  className="cosmic-level1-select"
                  title="Switch Profile / All Projects Scope"
                >
                  <option value="all">▦ All Projects</option>
                  <option value="global">🌐 Global Accounts</option>
                  {selectableProfiles.length > 0 && (
                    <optgroup label="Profiles">
                      {selectableProfiles.map((p) => {
                        const label = p.customName || p.displayName || 'Profile'
                        return (
                          <option key={p.id} value={p.id}>
                            👤 {label}
                          </option>
                        )
                      })}
                    </optgroup>
                  )}
                </select>
              </div>
            )}

            {/* Fast Live Search Bar */}
            {!leftCollapsed && (
              <div className="cosmic-search-box">
                <span className="cosmic-search-icon">🔍</span>
                <input
                  type="text"
                  placeholder="Search cards..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="cosmic-search-input"
                  aria-label="Search cards"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="cosmic-search-clear"
                    title="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenNewTab}
              className={`cosmic-nav-pill ${isNewTab ? 'is-active' : ''}`}
              title="Open Start Page New Tab"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              {!leftCollapsed && <span>New Tab (Start Page)</span>}
            </button>

            <button
              type="button"
              onClick={onOpenObservability}
              className="cosmic-nav-pill"
              title="Company Scrape Observability & Tokens"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              {!leftCollapsed && <span>Observability</span>}
            </button>

            {onOpenHub && (
              <button
                type="button"
                onClick={onOpenHub}
                className="cosmic-nav-pill"
                title="Merged Profile Hub (AI Supervisor & Cross-Card Sharing)"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
                {!leftCollapsed && <span>Profile Hub</span>}
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenApiDrawer('apis')}
              className="cosmic-nav-pill"
              title="Universal API & Network Monitor"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              {!leftCollapsed && <span>API Monitor</span>}
            </button>
          </div>

          {/* Categorized Project Cards (Freelance, Content Creation, Auto Knowledge Scraper) */}
          {!leftCollapsed ? (
            <div className="cosmic-cards-container">
              {displayProjects.length === 0 && (
                <div style={{ padding: '16px 8px', textAlign: 'center', color: '#727A8C', fontSize: '11.5px', lineHeight: 1.5 }}>
                  <p>{query ? `No cards match "${searchQuery}"` : 'No project cards under this scope.'}</p>
                </div>
              )}

              {/* 1. Freelancing Project Cards */}
              {freelanceCards.length > 0 && (
                <div>
                  <div className="cosmic-card-group-header">
                    <span>💼 Freelancing</span>
                    <span>{freelanceCards.length}</span>
                  </div>
                  {freelanceCards.map((card) => {
                    const isActive = card.id === activeProjectId
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => onSelectProject(card.id)}
                        className={`cosmic-card-item ${isActive ? 'is-active' : ''}`}
                      >
                        <span style={{ fontSize: '12px' }}>📁</span>
                        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {card.name}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              {/* 2. Content Creation Project Cards */}
              <div>
                <div className="cosmic-card-group-header">
                  <span>🎬 Content Creation</span>
                  <span>{contentCards.length}</span>
                </div>
                {contentCards.map((card) => {
                  const isActive = card.id === activeProjectId
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => onSelectProject(card.id)}
                      className={`cosmic-card-item ${isActive ? 'is-active' : ''}`}
                    >
                      <span style={{ fontSize: '12px' }}>🎥</span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {card.name}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* 3. Auto Knowledge Scrapers */}
              <div>
                <div className="cosmic-card-group-header">
                  <span>🔍 Knowledge Scrapers</span>
                  <span>{scraperCards.length}</span>
                </div>
                {scraperCards.map((card) => {
                  const isActive = card.id === activeProjectId
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => onSelectProject(card.id)}
                      className={`cosmic-card-item ${isActive ? 'is-active' : ''}`}
                    >
                      <span style={{ fontSize: '12px' }}>⚡</span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {card.name}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Recent Workspaces for Quick Jumps */}
              {recentWorkspaces && recentWorkspaces.length > 0 && (
                <div aria-label="Recent workspaces">
                  <div className="cosmic-card-group-header">
                    <span>Recent Workspaces</span>
                  </div>
                  {recentWorkspaces.slice(0, 3).map((w, idx) => (
                    <button
                      key={`${w.profileId}_${w.teamId}_${idx}`}
                      type="button"
                      onClick={() => onOpenWorkspace?.(w.profileId, w.appId, w.teamId)}
                      className="cosmic-card-item"
                    >
                      <span>💬</span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {w.name || w.teamId}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Dashboard Slot Rail */}
              {dashboardSlot && (
                <div style={{ marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid #232734' }}>
                  {dashboardSlot}
                </div>
              )}
            </div>
          ) : (
            <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
              <div style={{ fontSize: '14px', cursor: 'pointer' }} title="Freelancing Cards" onClick={onOpenCreateCard}>
                💼
              </div>
              <div style={{ fontSize: '14px', cursor: 'pointer' }} title="Content Cards" onClick={onOpenCreateCard}>
                🎬
              </div>
              <div style={{ fontSize: '14px', cursor: 'pointer' }} title="Knowledge Scrapers" onClick={onOpenCreateCard}>
                🔍
              </div>
            </div>
          )}

          {/* Footer: + New Project Card Button & Fast Action Buttons */}
          <div className="cosmic-sidebar-footer">
            <button
              type="button"
              onClick={onOpenCreateCard}
              className="cosmic-btn-primary"
              title="Create new isolated project card"
            >
              <span>+</span>
              {!leftCollapsed && <span>New Project Card</span>}
            </button>

            {!leftCollapsed && (
              <div className="cosmic-sidebar-footer-actions">
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="cosmic-sidebar-action-btn"
                    title="Global Settings Hub"
                    aria-label="Settings"
                  >
                    <span>⚙️</span>
                    <span>Settings</span>
                  </button>
                )}
                {onOpenHub && (
                  <button
                    type="button"
                    onClick={onOpenHub}
                    className="cosmic-sidebar-action-btn"
                    title="Profiles Hub"
                    aria-label="Profiles Hub"
                  >
                    <span>👥</span>
                    <span>Profiles</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER VIEWPORT STAGE (100% Full-Screen Webview Stage) */}
        <main className="cosmic-center-stage">
          {centerContent}
        </main>
      </div>

      {/* 1-Field Modal for Add Company from Sidebar */}
      {showAddCompanyModal && (
        <div className="cosmic-modal-overlay">
          <div className="cosmic-modal-card">
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px', color: '#FFFFFF' }}>
              Add Company
            </h3>
            <p style={{ fontSize: '12px', color: '#8C94A6', marginBottom: '16px' }}>
              Enter the company name. All profiles, project cards, and observability will be isolated to this company.
            </p>
            <form onSubmit={handleAddCompanySubmit}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#A0A8BA', marginBottom: '6px' }}>
                  COMPANY NAME
                </label>
                <input
                  type="text"
                  placeholder="e.g. Acme Corporation"
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  className="cosmic-input"
                  autoFocus
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowAddCompanyModal(false)}
                  className="cosmic-btn-secondary"
                  style={{ width: 'auto', padding: '8px 16px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCompany || !newCompanyName.trim()}
                  className="cosmic-btn-primary"
                  style={{ width: 'auto', padding: '8px 18px' }}
                >
                  {isSubmittingCompany ? 'Creating...' : 'Create Company'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
