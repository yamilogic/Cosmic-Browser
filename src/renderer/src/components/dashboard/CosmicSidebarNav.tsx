import React, { useMemo, useEffect, useCallback, useState } from 'react'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useProfileStore } from '../../hooks/useProfiles'
import { profileDisplayLabel, Profile } from '../../../../shared/types'

interface CosmicSidebarContentProps {
  isMinimalLook?: boolean
  isBasicLook?: boolean
  profiles?: Profile[]
  showSidebarProfileNavButton?: boolean
  showSidebarDashboardNavButton?: boolean
  showCosmicProfileNavButtons?: boolean
  onOpenProfilesHub?: () => void
  onNewProject?: () => void
}

export function CosmicSidebarContent({
  isMinimalLook = false,
  isBasicLook = false,
  profiles: propProfiles,
  showSidebarProfileNavButton: propShowProfileNavButton,
  showSidebarDashboardNavButton: propShowDashboardNavButton,
  showCosmicProfileNavButtons = true,
  onOpenProfilesHub,
  onNewProject
}: CosmicSidebarContentProps): React.JSX.Element {
  const cosmicLevel1 = useDashboardStore((s) => s.cosmicLevel1)
  const cosmicSelectedCardId = useDashboardStore((s) => s.cosmicSelectedCardId)
  const setCosmicNavigation = useDashboardStore((s) => s.setCosmicNavigation)
  const setPinnedOrder = useDashboardStore((s) => s.setPinnedOrder)
  const snapshot = useDashboardStore((s) => s.snapshot)
  const loadSnapshot = useDashboardStore((s) => s.loadSnapshot)
  const storeProfiles = useProfileStore((s) => s.profiles)
  const profiles = propProfiles && propProfiles.length > 0 ? propProfiles : storeProfiles

  const pinnedOrder = snapshot?.pinnedOrder ?? []

  const showProfileBtn =
    propShowProfileNavButton ??
    showCosmicProfileNavButtons ??
    true
  const showDashboardBtn =
    propShowDashboardNavButton ??
    showCosmicProfileNavButtons ??
    true
  const isFlatNav = isMinimalLook || isBasicLook
  const hasAnyQuickNav = !isFlatNav && (showProfileBtn || showDashboardBtn)

  // Ensure snapshot and profiles are loaded
  useEffect(() => {
    if (!snapshot) {
      void loadSnapshot().catch(() => undefined)
    }
    if (profiles.length === 0) {
      void useProfileStore.getState().loadProfiles().catch(() => undefined)
    }
  }, [snapshot, loadSnapshot, profiles.length])

  // All selectable user profiles (exclude special global-account-profile singleton)
  const selectableProfiles = useMemo(() => {
    return profiles.filter((p) => p.id !== 'global-account-profile')
  }, [profiles])

  // Active projects to display:
  // For 'all' (or minimal/basic or global): all active projects across all profiles
  // For a specific profile: all active projects for that profile
  // Pinned projects float to the top
  const displayedProjects = useMemo(() => {
    if (!snapshot) return []
    const uncompleted = (isFlatNav || cosmicLevel1 === 'all' || cosmicLevel1 === 'global')
      ? snapshot.projects.filter(
          (p) =>
            p.project.workflowStatus !== 'completed' &&
            p.project.workflowStatus !== 'removed'
        )
      : snapshot.projects.filter(
          (p) =>
            p.project.profileId === cosmicLevel1 &&
            p.project.workflowStatus !== 'completed' &&
            p.project.workflowStatus !== 'removed'
        )

    return [...uncompleted].sort((a, b) => {
      const aPinnedIndex = pinnedOrder.indexOf(a.project.id)
      const bPinnedIndex = pinnedOrder.indexOf(b.project.id)
      const aIsPinned = aPinnedIndex !== -1
      const bIsPinned = bPinnedIndex !== -1

      if (aIsPinned && bIsPinned) {
        return aPinnedIndex - bPinnedIndex
      }
      if (aIsPinned) return -1
      if (bIsPinned) return 1
      return 0
    })
  }, [snapshot, cosmicLevel1, isFlatNav, pinnedOrder])

  const handleTogglePin = useCallback(
    (projectId: string, e: React.MouseEvent) => {
      e.stopPropagation()
      const isPinned = pinnedOrder.includes(projectId)
      const nextOrder = isPinned
        ? pinnedOrder.filter((id) => id !== projectId)
        : [projectId, ...pinnedOrder.filter((id) => id !== projectId)]
      void setPinnedOrder(nextOrder)
    },
    [pinnedOrder, setPinnedOrder]
  )

  const [cardSearch, setCardSearch] = useState('')

  const filteredProjects = useMemo(() => {
    const q = cardSearch.trim().toLowerCase()
    if (!q) return displayedProjects
    return displayedProjects.filter((entry) => {
      const name = (entry.project.name || entry.project.teamName || '').toLowerCase()
      const client = (entry.project.clientName || '').toLowerCase()
      return name.includes(q) || client.includes(q)
    })
  }, [displayedProjects, cardSearch])

  // In Minimal/Basic look, always enforce 'all' navigation if currently set to something else,
  // and auto-select the first available project card if none is selected.
  useEffect(() => {
    if (isFlatNav) {
      if (cosmicLevel1 !== 'all') {
        setCosmicNavigation('all', cosmicSelectedCardId)
      }
      if (!cosmicSelectedCardId && displayedProjects.length > 0) {
        setCosmicNavigation('all', displayedProjects[0].project.id)
      }
    }
  }, [isFlatNav, cosmicLevel1, cosmicSelectedCardId, displayedProjects, setCosmicNavigation])

  const handleLevel1Change = useCallback(
    (val: string) => {
      if (val === 'all') {
        setCosmicNavigation('all', null)
      } else if (val === 'global') {
        setCosmicNavigation('global', null)
      } else {
        // Find first active project for this profile if available
        const matchingProjects = (snapshot?.projects ?? []).filter(
          (p) =>
            p.project.profileId === val &&
            p.project.workflowStatus !== 'completed' &&
            p.project.workflowStatus !== 'removed'
        )
        const firstId = matchingProjects[0]?.project.id ?? null
        setCosmicNavigation(val, firstId)
      }
    },
    [snapshot, setCosmicNavigation]
  )

  const isAllProjects = isFlatNav || cosmicLevel1 === 'all' || cosmicLevel1 === 'global'
  const isProfileSelected = Boolean(
    !isFlatNav && cosmicLevel1 && cosmicLevel1 !== 'all' && cosmicLevel1 !== 'global'
  )
  const showCardsSection = isAllProjects || isProfileSelected

  return (
    <div
      className="cosmic-sidebar-wrapper"
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: showCardsSection ? 1 : '0 0 auto',
        minHeight: 0,
        gap: '4px'
      }}
    >
      {/* Dropdown Navigation Container (Hidden in Minimal / Basic Look) */}
      {!isFlatNav && (
        <div
          className="cosmic-nav-selectors"
          style={{
            padding: showCardsSection ? '6px 10px 8px' : '0 0 2px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            background: showCardsSection ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
            borderBottom: showCardsSection ? '1px solid rgba(255, 255, 255, 0.06)' : 'none'
          }}
        >
          {/* Dropdown 1: Profile Filter */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <label
              htmlFor="cosmic-level1-select"
              style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--text-faint, #64748b)'
              }}
            >
              Profile
            </label>
            <select
              id="cosmic-level1-select"
              aria-label="Dashboard"
              value={cosmicLevel1}
              onChange={(e) => handleLevel1Change(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 10px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '7px',
                background: 'color-mix(in srgb, var(--surface, #1e293b) 90%, black)',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="all">▦ All Profiles (All Projects)</option>
              {selectableProfiles.length > 0 && (
                <optgroup label="Individual Profiles">
                  {selectableProfiles.map((p) => {
                    const label = profileDisplayLabel(p)
                    const emailSuffix =
                      p.displayName && p.displayName !== label ? ` (${p.displayName})` : ''
                    return (
                      <option key={p.id} value={p.id}>
                        👤 {label}
                        {emailSuffix}
                      </option>
                    )
                  })}
                </optgroup>
              )}
              <option value="global">🌐 Global Accounts</option>
            </select>
          </div>

          {/* Dropdown 2: Project Cards Filter (Cascades directly from Profile Filter) */}
          {cosmicLevel1 !== 'global' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <label
                htmlFor="cosmic-project-card-select"
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--text-faint, #64748b)'
                }}
              >
                Project Card
              </label>
              <select
                id="cosmic-project-card-select"
                aria-label="Select Project Card"
                value={cosmicSelectedCardId || ''}
                onChange={(e) => {
                  const val = e.target.value
                  if (!val) {
                    setCosmicNavigation(cosmicLevel1, null)
                  } else {
                    setCosmicNavigation(cosmicLevel1, val)
                    useDashboardStore.getState().setBasicNavigation(val, 'slack')
                    useProfileStore.getState().clearActiveApp()
                    void window.api?.profiles?.setEmbedVisible?.(false)
                    void window.api?.profiles?.clearCardSlackEmbed?.()
                  }
                }}
                style={{
                  width: '100%',
                  padding: '6px 10px',
                  fontSize: '12px',
                  fontWeight: 600,
                  borderRadius: '7px',
                  background: 'color-mix(in srgb, var(--surface, #1e293b) 90%, black)',
                  color: cosmicSelectedCardId ? '#fff' : '#94a3b8',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                {displayedProjects.length === 0 ? (
                  <option value="">(No project cards for this profile)</option>
                ) : (
                  <>
                    <option value="">
                      {cosmicSelectedCardId ? '— Switch Project Card —' : '📁 Select a Project Card...'}
                    </option>
                    {displayedProjects.map((entry) => {
                      const isPinned = pinnedOrder.includes(entry.project.id)
                      const name = entry.project.name || entry.project.teamName || 'Project'
                      const clientSuffix = entry.project.clientName ? ` [${entry.project.clientName}]` : ''
                      return (
                        <option key={entry.project.id} value={entry.project.id}>
                          {isPinned ? '📌 ' : '📁 '}
                          {name}
                          {clientSuffix}
                        </option>
                      )
                    })}
                  </>
                )}
              </select>
            </div>
          )}
        </div>
      )}

      {/* When All Projects or a Profile is selected: Show Profile & Dashboard buttons + compact projects list */}
      {showCardsSection && (
        <div
          className="cosmic-profile-section"
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            minHeight: 0,
            overflow: 'hidden'
          }}
        >
          {/* Quick Action Navigation Buttons */}
          {hasAnyQuickNav && (
            <div
              className="cosmic-quick-nav-buttons"
              style={{
                display: 'grid',
                gridTemplateColumns: showProfileBtn && showDashboardBtn ? '1fr 1fr' : '1fr',
                gap: '6px',
                padding: '6px 10px 4px'
              }}
            >
              {showProfileBtn && (
                <button
                  type="button"
                  onClick={() => onOpenProfilesHub?.()}
                  title={isAllProjects ? 'Open Profiles Management Hub' : 'Open Profile Accounts Hub'}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '7px 8px',
                    borderRadius: '6px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#fff',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>{isAllProjects ? '👥' : '👤'}</span>
                  <span>{isAllProjects ? 'All Profiles' : 'Profile'}</span>
                </button>
              )}

              {showDashboardBtn && (
                <button
                  type="button"
                  onClick={() => {
                    setCosmicNavigation(cosmicLevel1, null)
                    void window.api?.profiles?.setEmbedVisible?.(false)
                    void window.api?.profiles?.clearCardSlackEmbed?.()
                  }}
                  title={isAllProjects ? 'View All Projects Dashboard' : 'View Projects Dashboard for this Profile'}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '7px 8px',
                    borderRadius: '6px',
                    background:
                      cosmicSelectedCardId === null
                        ? 'color-mix(in srgb, var(--accent, #6366f1) 22%, transparent)'
                        : 'rgba(255, 255, 255, 0.05)',
                    border:
                      cosmicSelectedCardId === null
                        ? '1px solid var(--accent, #6366f1)'
                        : '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#fff',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>▦</span>
                  <span>{isAllProjects ? 'Full Dashboard' : 'Dashboard'}</span>
                </button>
              )}
            </div>
          )}

          {/* Compact Project Cards List */}
          <div
            className="cosmic-profile-projects-list"
            style={{
              padding: '6px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              flex: 1,
              overflowY: 'auto'
            }}
          >
            {/* Live Search Input */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '4px 8px',
                marginBottom: '2px',
                background: 'rgba(0, 0, 0, 0.25)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '6px'
              }}
            >
              <span style={{ fontSize: '11px', color: '#64748b', marginRight: '6px' }}>🔍</span>
              <input
                type="text"
                placeholder="Search cards..."
                value={cardSearch}
                onChange={(e) => setCardSearch(e.target.value)}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#fff',
                  fontSize: '11.5px',
                  fontFamily: 'inherit'
                }}
                aria-label="Search cards"
              />
              {cardSearch && (
                <button
                  type="button"
                  onClick={() => setCardSearch('')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                    fontSize: '12px',
                    padding: 0
                  }}
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '2px 4px 4px'
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--text-faint, #64748b)'
                }}
              >
                Projects ({filteredProjects.length})
              </span>
              {onNewProject && (
                <button
                  type="button"
                  onClick={onNewProject}
                  title="Create New Project"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--accent, #6366f1)',
                    fontSize: '11px',
                    fontWeight: 650,
                    cursor: 'pointer',
                    padding: '0 2px'
                  }}
                >
                  + New
                </button>
              )}
            </div>

            {filteredProjects.length === 0 ? (
              <div
                style={{
                  padding: '16px 8px',
                  textAlign: 'center',
                  color: 'var(--text-faint, #64748b)',
                  fontSize: '12px',
                  lineHeight: 1.5
                }}
              >
                <p>{cardSearch ? `No cards match "${cardSearch}"` : 'No active project cards found.'}</p>
                <p style={{ marginTop: '4px', fontSize: '11.5px' }}>
                  Click <b>+ Project</b> below to create one.
                </p>
              </div>
            ) : (
              filteredProjects.map((entry) => {
                const isSelected = cosmicSelectedCardId === entry.project.id
                const isPinned = pinnedOrder.includes(entry.project.id)
                const projName = entry.project.name || entry.project.teamName || 'Project'
                const clientName = entry.project.clientName
                const profileObj = isAllProjects
                  ? profiles.find((p) => p.id === entry.project.profileId)
                  : null
                const profileLabel = profileObj ? profileDisplayLabel(profileObj) : null
                const subtitle = isAllProjects
                  ? profileLabel || (clientName ? `Client: ${clientName}` : null)
                  : (clientName ? `Client: ${clientName}` : null)

                return (
                  <div
                    key={entry.project.id}
                    className={`cosmic-project-card-row ${isSelected ? 'is-selected' : ''}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      width: '100%'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCosmicNavigation(cosmicLevel1, entry.project.id)
                        useProfileStore.getState().clearActiveApp()
                        void window.api?.profiles?.setEmbedVisible?.(false)
                        void window.api?.profiles?.clearCardSlackEmbed?.()
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '9px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        background: isSelected
                          ? 'color-mix(in srgb, var(--accent, #6366f1) 22%, transparent)'
                          : 'rgba(255, 255, 255, 0.03)',
                        border: isSelected
                          ? '1px solid var(--accent, #6366f1)'
                          : '1px solid rgba(255, 255, 255, 0.06)',
                        color: isSelected ? '#fff' : 'var(--text, #e2e8f0)',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.15s ease',
                        flex: 1,
                        minWidth: 0
                      }}
                    >
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          background:
                            entry.project.workflowStatus === 'active' ||
                            !entry.project.workflowStatus
                              ? '#22c55e'
                              : '#f59e0b',
                          flexShrink: 0
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 650,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {projName}
                        </span>
                        {subtitle && (
                          <span
                            style={{
                              fontSize: '10.5px',
                              color: 'var(--text-faint, #64748b)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {subtitle}
                          </span>
                        )}
                      </div>
                      {isSelected && (
                        <span
                          style={{
                            fontSize: '10px',
                            color: 'var(--accent, #6366f1)',
                            fontWeight: 700
                          }}
                        >
                          ●
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      className={`cosmic-card-pin-btn ${isPinned ? 'is-pinned' : ''}`}
                      onClick={(e) => handleTogglePin(entry.project.id, e)}
                      title={isPinned ? 'Unpin project' : 'Pin project to top & bookmarks bar'}
                      aria-label={isPinned ? `Unpin ${projName}` : `Pin ${projName}`}
                      aria-pressed={isPinned}
                    >
                      📌
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export const CosmicSidebarNav = CosmicSidebarContent
export default CosmicSidebarContent
