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

  // Actions
  onSelectCompany: (company: Company) => void
  onCreateCompany: (name: string) => Promise<void>
  onSelectProfile: (profile: Profile) => void
  onSelectProject: (projectId: string) => void
  onOpenNewTab: () => void
  onOpenCreateCard: () => void
  onOpenObservability: () => void
  onOpenApiDrawer: (tab?: 'apis' | 'logs' | 'auth') => void
  onOpenHub?: () => void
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
  activeProfile,
  profiles,
  projects,
  activeProjectId,
  isNewTab,
  onSelectCompany,
  onCreateCompany,
  onSelectProfile,
  onSelectProject,
  onOpenNewTab,
  onOpenCreateCard,
  onOpenObservability,
  onOpenApiDrawer,
  onOpenHub,
  dashboardSlot,
  recentWorkspaces,
  onOpenWorkspace,
  topBar,
  centerContent
}) => {
  const [leftCollapsed, setLeftCollapsed] = useState(false)
  const [rightOpen, setRightOpen] = useState(false)
  const [rightActiveTab, setRightActiveTab] = useState<'ai' | 'tools' | 'settings'>('ai')

  // Listen to Ctrl+B for instant 100% full-screen toggle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        setLeftCollapsed((prev) => !prev)
        setRightOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Categorize cards by type
  const freelanceCards = projects.filter((p) => !p.cardType || p.cardType === 'freelance')
  const contentCards = projects.filter((p) => p.cardType === 'content_creation')
  const scraperCards = projects.filter((p) => p.cardType === 'knowledge_scraper')

  return (
    <div className="flex flex-col w-screen h-screen overflow-hidden bg-[#0A0B0E] text-slate-200">
      {/* 1. Top Navigation Chrome (OmniboxBar) */}
      <div className="w-full shrink-0 z-30">{topBar}</div>

      {/* 2. Main Workspace Body (3-Pane: Left Sidebar + Center Viewport + Right Brave Strip) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* LEFT SIDEBAR: Scope & Card Navigator */}
        <aside
          className={`shrink-0 bg-[#0E1017] border-r border-[#2A2F3D] flex flex-col transition-all duration-200 select-none ${
            leftCollapsed ? 'w-14 items-center' : 'w-60'
          }`}
        >
          {/* Collapse Toggle & Brand Pill / Company Switcher */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#2A2F3D]/60 h-10">
            {!leftCollapsed ? (
              <div className="flex items-center gap-1.5 truncate">
                <select
                  value={activeCompany?.id || ''}
                  onChange={(e) => {
                    const found = companies.find((c) => c.id === e.target.value)
                    if (found) onSelectCompany(found)
                  }}
                  className="bg-transparent text-xs font-bold uppercase tracking-wider text-slate-300 focus:outline-none cursor-pointer truncate max-w-[140px]"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#11131A] text-white">
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    const name = window.prompt('Enter new company name:')
                    if (name?.trim()) await onCreateCompany(name.trim())
                  }}
                  className="text-slate-400 hover:text-white text-xs px-1"
                  title="Add Company"
                >
                  +
                </button>
              </div>
            ) : (
              <div className="w-5 h-5 rounded-md bg-[#FF5500]/20 text-[#FF5500] flex items-center justify-center font-bold text-[10px]">
                {(activeCompany?.name || 'W').charAt(0).toUpperCase()}
              </div>
            )}
            <button
              type="button"
              onClick={() => setLeftCollapsed(!leftCollapsed)}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-[#1E222D] transition-colors"
              title={leftCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar (Ctrl+B)'}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d={leftCollapsed ? 'M13 5l7 7-7 7M5 5l7 7-7 7' : 'M11 19l-7-7 7-7m8 14l-7-7 7-7'}
                />
              </svg>
            </button>
          </div>

          {/* Quick Actions (Observability & New Tab) */}
          <div className="p-2 space-y-1 border-b border-[#2A2F3D]/40">
            <button
              type="button"
              onClick={onOpenNewTab}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                isNewTab
                  ? 'bg-[#FF5500] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-[#1E222D]'
              }`}
              title="Open Start Page New Tab"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              {!leftCollapsed && <span>New Tab (Start Page)</span>}
            </button>

            <button
              type="button"
              onClick={onOpenObservability}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-[#1E222D] transition-colors"
              title="Company Observability & Audit Logs"
            >
              <svg className="w-4 h-4 shrink-0 text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              {!leftCollapsed && <span>Company Observability</span>}
            </button>
          </div>

          {/* Cards & Profiles List */}
          <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4 text-xs font-medium">
            {/* 0. Profiles Section (Matching Image 3 & 7) */}
            <div>
              {!leftCollapsed && (
                <div className="flex items-center justify-between px-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>👤 Profiles</span>
                  <span className="text-[10px] text-slate-500">{profiles.length}</span>
                </div>
              )}
              <div className="space-y-0.5">
                {profiles.map((prof) => {
                  const isCurrent = activeProfile?.id === prof.id
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => onSelectProfile(prof)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-colors truncate ${
                        isCurrent
                          ? 'bg-[#1E222D] text-white border-l-2 border-sky-400 font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-[#1E222D]/50'
                      }`}
                      title={prof.customName || prof.displayName}
                    >
                      <div className="w-4 h-4 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 flex items-center justify-center text-[9px] font-bold shrink-0">
                        {(prof.customName || prof.displayName || 'P').charAt(0).toUpperCase()}
                      </div>
                      {!leftCollapsed && (
                        <span className="truncate">{prof.customName || prof.displayName}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Recent Workspaces Navigation Strip */}
            {recentWorkspaces && recentWorkspaces.length > 0 && (
              <nav aria-label="Recent workspaces">
                {!leftCollapsed && (
                  <div className="flex items-center justify-between px-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <span>Recent workspaces</span>
                  </div>
                )}
                <div className="space-y-0.5">
                  {recentWorkspaces.map((rw) => (
                    <button
                      key={`${rw.profileId}-${rw.appId}-${rw.teamId}`}
                      type="button"
                      onClick={() => onOpenWorkspace?.(rw.profileId, rw.appId, rw.teamId)}
                      className="w-full text-left px-2 py-1 rounded text-xs text-slate-300 hover:text-white hover:bg-[#1E222D] truncate"
                    >
                      {rw.name || rw.teamId}
                    </button>
                  ))}
                </div>
              </nav>
            )}

            {/* Profile Hubs Section (Ticket 03) */}
            {onOpenHub && (
              <div>
                {!leftCollapsed && (
                  <div className="flex items-center justify-between px-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <span>⚡ Profile Hubs</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={onOpenHub}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#1E222D]/50 transition-colors"
                  title="Open Unified Profile Hub with Supervisor AI"
                >
                  <span className="w-2 h-2 rounded-full bg-violet-400 shrink-0 animate-pulse" />
                  {!leftCollapsed && <span>Merged Hub (AI Supervisor)</span>}
                </button>
              </div>
            )}

            {/* 1. Freelancing Cards */}
            <div>
              {!leftCollapsed && (
                <div className="flex items-center justify-between px-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>💼 Freelance Cards</span>
                  <span className="text-[10px] text-slate-500">{freelanceCards.length}</span>
                </div>
              )}
              <div className="space-y-0.5">
                {freelanceCards.map((p) => {
                  const isActive = !isNewTab && activeProjectId === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectProject(p.id)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-colors truncate ${
                        isActive
                          ? 'bg-[#1E222D] text-white border-l-2 border-[#FF5500] font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-[#1E222D]/50'
                      }`}
                      title={p.name}
                    >
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      {!leftCollapsed && <span className="truncate">{p.name}</span>}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 2. Content Creation Cards */}
            <div>
              {!leftCollapsed && (
                <div className="flex items-center justify-between px-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>🎬 Content Creation</span>
                  <span className="text-[10px] text-slate-500">{contentCards.length}</span>
                </div>
              )}
              <div className="space-y-0.5">
                {contentCards.map((p) => {
                  const isActive = !isNewTab && activeProjectId === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectProject(p.id)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-colors truncate ${
                        isActive
                          ? 'bg-[#1E222D] text-white border-l-2 border-violet-500 font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-[#1E222D]/50'
                      }`}
                      title={p.name}
                    >
                      <span className="w-2 h-2 rounded-full bg-violet-400 shrink-0" />
                      {!leftCollapsed && <span className="truncate">{p.name}</span>}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 3. Auto Knowledge Scrapers */}
            <div>
              {!leftCollapsed && (
                <div className="flex items-center justify-between px-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>🧠 Knowledge Scrapers</span>
                  <span className="text-[10px] text-slate-500">{scraperCards.length}</span>
                </div>
              )}
              <div className="space-y-0.5">
                {scraperCards.map((p) => {
                  const isActive = !isNewTab && activeProjectId === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectProject(p.id)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-colors truncate ${
                        isActive
                          ? 'bg-[#1E222D] text-white border-l-2 border-sky-500 font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-[#1E222D]/50'
                      }`}
                      title={p.name}
                    >
                      <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
                      {!leftCollapsed && <span className="truncate">{p.name}</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Optional Legacy Dashboard Rail Slot */}
          {dashboardSlot && (
            <div className="p-2 border-t border-[#2A2F3D]/40">
              {dashboardSlot}
            </div>
          )}

          {/* Bottom + New Card Button */}
          <div className="p-2 border-t border-[#2A2F3D]/50">
            <button
              type="button"
              onClick={onOpenCreateCard}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#161922] hover:bg-[#1E222D] border border-[#2A2F3D] text-xs font-semibold text-white transition-colors"
              title="Create New Card"
            >
              <span>+</span>
              {!leftCollapsed && <span>New Project Card</span>}
            </button>
          </div>
        </aside>

        {/* CENTER VIEWPORT STAGE (100% Full-Screen Webview Stage) */}
        <main className="flex-1 flex flex-col min-w-0 h-full relative overflow-hidden bg-[#0A0B0E]">
          {centerContent}
        </main>

        {/* RIGHT SIDEBAR: Brave-Style Strip (Image 5) */}
        <aside className="shrink-0 flex z-20">
          {/* Expanded Drawer Pane */}
          {rightOpen && (
            <div className="w-72 bg-[#11131A] border-l border-[#2A2F3D] flex flex-col shadow-2xl animate-in slide-in-from-right duration-150">
              <div className="flex items-center justify-between px-3 py-2 border-b border-[#2A2F3D] bg-[#0E1017]">
                <span className="text-xs font-semibold text-slate-200">
                  {rightActiveTab === 'ai'
                    ? '🤖 AI Copilot'
                    : rightActiveTab === 'tools'
                      ? '⚡ Quick Tools'
                      : '⚙️ Settings'}
                </span>
                <button
                  type="button"
                  onClick={() => setRightOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-[#1E222D]"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 p-3 overflow-y-auto text-xs space-y-3">
                {rightActiveTab === 'ai' && (
                  <div className="space-y-3">
                    <p className="text-slate-400">
                      Unified AI Assistant is active for this workspace partition.
                    </p>
                    <div className="p-2.5 rounded-lg bg-[#161922] border border-[#2A2F3D]">
                      <p className="font-semibold text-slate-200">Autonomous Actions</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Reads context from active card and drafts replies/actions.
                      </p>
                    </div>
                  </div>
                )}
                {rightActiveTab === 'tools' && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => onOpenApiDrawer('apis')}
                      className="w-full text-left p-2.5 rounded-lg bg-[#161922] hover:bg-[#1E222D] border border-[#2A2F3D]"
                    >
                      <p className="font-semibold text-slate-200">⚡ Live Network Traffic</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Inspect all GET/POST/PUT/DELETE calls</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenApiDrawer('auth')}
                      className="w-full text-left p-2.5 rounded-lg bg-[#161922] hover:bg-[#1E222D] border border-[#2A2F3D]"
                    >
                      <p className="font-semibold text-slate-200">🔑 Captured Tokens</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">View Bearer & session tokens</p>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 40px Slim Vertical Icon Rail (Matching Image 5) */}
          <div className="w-10 bg-[#0E1017] border-l border-[#2A2F3D] flex flex-col items-center py-2 space-y-3">
            <button
              type="button"
              onClick={() => {
                setRightActiveTab('ai')
                setRightOpen(!rightOpen || rightActiveTab !== 'ai')
              }}
              className={`p-2 rounded-lg transition-colors ${
                rightOpen && rightActiveTab === 'ai'
                  ? 'text-violet-400 bg-violet-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#1E222D]'
              }`}
              title="AI Copilot (Image 5)"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => onOpenApiDrawer('apis')}
              className="p-2 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-[#1E222D] transition-colors"
              title="Live API & Network Monitor"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => onOpenApiDrawer('auth')}
              className="p-2 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-[#1E222D] transition-colors"
              title="Auth & Session Token Vault"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => {
                setRightActiveTab('tools')
                setRightOpen(!rightOpen || rightActiveTab !== 'tools')
              }}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#1E222D] transition-colors"
              title="Controller Suite"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
            </button>

            <div className="flex-1" />

            <button
              type="button"
              onClick={() => {
                setRightActiveTab('settings')
                setRightOpen(!rightOpen || rightActiveTab !== 'settings')
              }}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-[#1E222D] transition-colors"
              title="Settings (Image 5)"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
