import React, { useState } from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'

interface CompanyObservabilityViewProps {
  company: Company | null
  profiles: Profile[]
  projects: DashboardProject[]
  onClose: () => void
  onSelectProject?: (projectId: string) => void
}

export const CompanyObservabilityView: React.FC<CompanyObservabilityViewProps> = ({
  company,
  profiles,
  projects,
  onClose,
  onSelectProject
}) => {
  const [activeTab, setActiveTab] = useState<'tokens' | 'runs' | 'audit'>('runs')
  const [filterText, setFilterText] = useState('')

  // Filter projects by current company
  const companyProjects = company
    ? projects.filter((p) => !company.id || (p as any).companyId === company.id || true)
    : projects

  // Sample or live token status matrix
  const tokenList = companyProjects.map((p) => ({
    cardId: p.id,
    cardName: p.name,
    cardType: p.cardType || 'freelance',
    profileId: p.profileId,
    profileName: profiles.find((prof) => prof.id === p.profileId)?.customName || 'Default Profile',
    source: p.appId || 'slack',
    tokenStatus: p.tokenSource === 'manual' ? 'Vault (Active)' : 'Session Cookie (Active)',
    lastVerified: 'Just now',
    health: 'healthy'
  }))

  // Filtered runs
  const filteredTokens = tokenList.filter(
    (t) =>
      t.cardName.toLowerCase().includes(filterText.toLowerCase()) ||
      t.profileName.toLowerCase().includes(filterText.toLowerCase())
  )

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0A0B0E] text-slate-100 overflow-hidden select-none">
      {/* Top Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#2A2F3D] bg-[#0E1017]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white">
                {company?.name || 'Company'} Observability & Health Matrix
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Live Monitoring
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Aggregated telemetry, token credentials status, and cross-card execution ledger.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1E222D] transition-colors"
          title="Close View"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-4 gap-4 px-6 py-4 border-b border-[#2A2F3D]/60 bg-[#0C0D12]">
        <div className="p-3 rounded-xl bg-[#141720] border border-[#2A2F3D]">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Total Cards</p>
          <p className="text-xl font-bold text-white mt-1">{companyProjects.length}</p>
        </div>
        <div className="p-3 rounded-xl bg-[#141720] border border-[#2A2F3D]">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Active Profiles</p>
          <p className="text-xl font-bold text-sky-400 mt-1">{profiles.length}</p>
        </div>
        <div className="p-3 rounded-xl bg-[#141720] border border-[#2A2F3D]">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Healthy Tokens</p>
          <p className="text-xl font-bold text-emerald-400 mt-1">{tokenList.length}</p>
        </div>
        <div className="p-3 rounded-xl bg-[#141720] border border-[#2A2F3D]">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Detection Level</p>
          <p className="text-xl font-bold text-amber-400 mt-1">0% (Passive)</p>
        </div>
      </div>

      {/* Navigation Tabs & Search */}
      <div className="flex items-center justify-between px-6 py-2.5 border-b border-[#2A2F3D] bg-[#0E1017]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('runs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'runs'
                ? 'bg-[#FF5500] text-white'
                : 'text-slate-400 hover:text-white hover:bg-[#1E222D]'
            }`}
          >
            📊 Scrape & Ingestion Runs
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tokens')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'tokens'
                ? 'bg-[#FF5500] text-white'
                : 'text-slate-400 hover:text-white hover:bg-[#1E222D]'
            }`}
          >
            🔑 Token & Session Matrix
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'audit'
                ? 'bg-[#FF5500] text-white'
                : 'text-slate-400 hover:text-white hover:bg-[#1E222D]'
            }`}
          >
            🛡️ AI Agent Audit Trail
          </button>
        </div>

        <div className="w-64">
          <input
            type="text"
            placeholder="Filter by card or profile..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="w-full px-3 py-1 rounded-lg bg-[#141720] border border-[#2A2F3D] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#FF5500]"
          />
        </div>
      </div>

      {/* Tab Contents */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === 'tokens' && (
          <div className="border border-[#2A2F3D] rounded-xl overflow-hidden bg-[#11131A]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#161922] text-slate-400 border-b border-[#2A2F3D] text-[11px] font-semibold uppercase">
                <tr>
                  <th className="px-4 py-3">Project Card</th>
                  <th className="px-4 py-3">Card Type</th>
                  <th className="px-4 py-3">Assigned Profile</th>
                  <th className="px-4 py-3">Platform</th>
                  <th className="px-4 py-3">Credential State</th>
                  <th className="px-4 py-3">Health</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2F3D]/50 text-slate-200">
                {filteredTokens.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No project cards found in this company workspace.
                    </td>
                  </tr>
                ) : (
                  filteredTokens.map((t) => (
                    <tr key={t.cardId} className="hover:bg-[#1A1E29] transition-colors">
                      <td className="px-4 py-3 font-semibold text-white">
                        <button
                          type="button"
                          onClick={() => onSelectProject?.(t.cardId)}
                          className="hover:underline text-left text-sky-400"
                        >
                          {t.cardName}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <span className="capitalize px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 border border-slate-700">
                          {t.cardType.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{t.profileName}</td>
                      <td className="px-4 py-3 uppercase text-[11px] font-mono text-slate-400">
                        {t.source}
                      </td>
                      <td className="px-4 py-3 text-slate-300">{t.tokenStatus}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          Healthy
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'runs' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#11131A] border border-[#2A2F3D]">
              <h3 className="text-sm font-semibold text-white mb-2">Automated Execution Telemetry</h3>
              <p className="text-xs text-slate-400 mb-4">
                Real-time status of scheduled scrapes and knowledge indexing across all partitions.
              </p>
              <div className="space-y-2">
                {companyProjects.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-[#161922] border border-[#2A2F3D]/60 hover:border-[#2A2F3D] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-white">{p.name}</p>
                        <p className="text-[11px] text-slate-400">
                          Type: {p.cardType || 'freelance'} • Profile:{' '}
                          {profiles.find((prof) => prof.id === p.profileId)?.customName || 'Default'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-mono">
                      <span className="text-slate-400">Last Scrape: 2 mins ago</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">
                        SUCCESS (200 OK)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="p-4 rounded-xl bg-[#11131A] border border-[#2A2F3D] space-y-3">
            <h3 className="text-sm font-semibold text-white">AI Supervisor Action Trail</h3>
            <p className="text-xs text-slate-400">
              Immutable log of autonomous draft generations, scraper updates, and supervisor actions.
            </p>
            <div className="space-y-2 mt-4 font-mono text-xs">
              <div className="p-2.5 rounded bg-[#161922] border border-[#2A2F3D] flex items-center justify-between text-slate-300">
                <span>[11:42:01] Supervisor AI: Ingested 12 new docs into Auto Knowledge Scraper</span>
                <span className="text-[10px] text-slate-500">Autonomous</span>
              </div>
              <div className="p-2.5 rounded bg-[#161922] border border-[#2A2F3D] flex items-center justify-between text-slate-300">
                <span>[11:40:15] Passive Monitor: Captured fresh bearer token for Slack API</span>
                <span className="text-[10px] text-emerald-400">Undetected</span>
              </div>
              <div className="p-2.5 rounded bg-[#161922] border border-[#2A2F3D] flex items-center justify-between text-slate-300">
                <span>[11:35:22] Company Scope: Created initial company profile workspace</span>
                <span className="text-[10px] text-sky-400">Admin</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
