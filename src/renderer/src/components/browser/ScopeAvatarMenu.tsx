import React, { useState, useEffect, useRef } from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { Profile } from '../../../../shared/types'

interface ScopeAvatarMenuProps {
  activeCompany: Company | null
  companies: Company[]
  activeProfile: Profile | null
  profiles: Profile[]
  onSelectCompany: (company: Company) => void
  onCreateCompany: (name: string) => Promise<void>
  onSelectProfile: (profile: Profile) => void
  onOpenObservability?: () => void
}

export const ScopeAvatarMenu: React.FC<ScopeAvatarMenuProps> = ({
  activeCompany,
  companies,
  activeProfile,
  profiles,
  onSelectCompany,
  onCreateCompany,
  onSelectProfile,
  onOpenObservability
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false)
  const [newCompanyName, setNewCompanyName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent): void => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick)
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [isOpen])

  const handleCreateCompanySubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!newCompanyName.trim()) return
    setIsSubmitting(true)
    setError(null)
    try {
      await onCreateCompany(newCompanyName.trim())
      setNewCompanyName('')
      setShowAddCompanyModal(false)
      setIsOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create company')
    } finally {
      setIsSubmitting(false)
    }
  }

  const companyInitial = activeCompany?.name ? activeCompany.name.charAt(0).toUpperCase() : 'C'
  const profileName = activeProfile?.customName || activeProfile?.displayName || 'Default Profile'

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Trigger Button: Avatar & Scope Indicator */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#161922] hover:bg-[#1E222D] border border-[#2A2F3D] text-[#F8FAFC] transition-colors focus:outline-none focus:ring-1 focus:ring-[#FF5500]"
        title="Switch Company or Profile"
      >
        <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-[#FF5500] to-[#FF8800] flex items-center justify-center font-bold text-xs text-white shadow-sm">
          {companyInitial}
        </div>
        <div className="flex flex-col text-left text-xs leading-tight pr-1">
          <span className="font-semibold text-slate-200 truncate max-w-[110px]">
            {activeCompany?.name || 'My Company'}
          </span>
          <span className="text-[10px] text-slate-400 truncate max-w-[110px]">{profileName}</span>
        </div>
        <svg
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu (Matching Images 3 & 7) */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-72 rounded-xl bg-[#161922] border border-[#2A2F3D] shadow-2xl py-2 z-50 text-slate-200 animate-in fade-in zoom-in-95 duration-100">
          {/* Active Header */}
          <div className="px-4 py-2 border-b border-[#2A2F3D]">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Active Workspace</p>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-7 h-7 rounded-md bg-[#FF5500] flex items-center justify-center font-bold text-sm text-white">
                {companyInitial}
              </div>
              <div className="overflow-hidden">
                <p className="font-semibold text-sm text-slate-100 truncate">{activeCompany?.name || 'Company Scope'}</p>
                <p className="text-xs text-slate-400 truncate">{profileName}</p>
              </div>
            </div>
          </div>

          {/* Companies Section */}
          <div className="px-2 py-2">
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Companies</span>
              <button
                type="button"
                onClick={() => {
                  setShowAddCompanyModal(true)
                  setIsOpen(false)
                }}
                className="text-xs font-medium text-[#FF5500] hover:text-[#FFA040] transition-colors"
              >
                + Add Company
              </button>
            </div>

            <div className="mt-1 max-h-36 overflow-y-auto space-y-0.5">
              {companies.map((c) => {
                const isActive = activeCompany?.id === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectCompany(c)
                      setIsOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors ${
                      isActive ? 'bg-[#1E222D] text-white font-medium' : 'hover:bg-[#1E222D]/60 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <div className="w-4 h-4 rounded bg-[#2A2F3D] flex items-center justify-center text-[10px] text-slate-300 font-bold">
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="truncate">{c.name}</span>
                    </div>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-[#FF5500] shadow-[0_0_8px_#FF5500]" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Profiles Section */}
          <div className="px-2 py-2 border-t border-[#2A2F3D]">
            <div className="px-2 py-1">
              <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Profiles in Company</span>
            </div>
            <div className="mt-1 max-h-32 overflow-y-auto space-y-0.5">
              {profiles.map((p) => {
                const isActive = activeProfile?.id === p.id
                const pLabel = p.customName || p.displayName || 'Profile'
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelectProfile(p)
                      setIsOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors ${
                      isActive ? 'bg-[#1E222D] text-white font-medium' : 'hover:bg-[#1E222D]/60 text-slate-300'
                    }`}
                  >
                    <span className="truncate">{pLabel}</span>
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Observability Button */}
          {onOpenObservability && (
            <div className="px-2 pt-1 border-t border-[#2A2F3D]">
              <button
                type="button"
                onClick={() => {
                  onOpenObservability()
                  setIsOpen(false)
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-[#1E222D] transition-colors"
              >
                <svg className="w-4 h-4 text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <span>Company Observability</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add Company Modal (Strictly 1 Field: Company Name) */}
      {showAddCompanyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-[#161922] border border-[#2A2F3D] rounded-xl w-full max-w-sm p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-slate-100">Create New Company</h3>
            <p className="text-xs text-slate-400 mt-1">
              Enter your organization name. Your workspace, rules, and observability ledger will be provisioned automatically.
            </p>

            <form onSubmit={handleCreateCompanySubmit} className="mt-4 space-y-3">
              <div>
                <label htmlFor="company-name-input" className="block text-xs font-medium text-slate-300 mb-1">Company Name</label>
                <input
                  id="company-name-input"
                  type="text"
                  autoFocus
                  required
                  placeholder="e.g. Acme Corp, Orbit Labs"
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0C0D11] border border-[#2A2F3D] text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-1 focus:ring-[#FF5500]"
                />
              </div>

              {error && <p className="text-xs text-rose-400">{error}</p>}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCompanyModal(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !newCompanyName.trim()}
                  className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#FF5500] hover:bg-[#FF6611] text-white transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Creating...' : 'Create Company'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
