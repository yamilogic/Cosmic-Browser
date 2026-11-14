import React, { useState, useEffect } from 'react'
import { ScopeAvatarMenu } from './ScopeAvatarMenu'
import type { Company } from '../../../../shared/company-contract'
import type { Profile } from '../../../../shared/types'

interface OmniboxBarProps {
  currentUrl: string
  activeCompany: Company | null
  companies: Company[]
  activeProfile: Profile | null
  profiles: Profile[]
  onNavigate: (url: string) => void
  onGoBack: () => void
  onGoForward: () => void
  onReload: () => void
  onSelectCompany: (company: Company) => void
  onCreateCompany: (name: string) => Promise<void>
  onSelectProfile: (profile: Profile) => void
  onToggleRightSidebar: () => void
  onToggleFullScreen: () => void
  onOpenObservability: () => void
  isFullScreen?: boolean
}

const DEFAULT_BOOKMARKS = [
  { name: 'Claude', url: 'https://claude.ai' },
  { name: 'ChatGPT', url: 'https://chatgpt.com' },
  { name: 'GitHub', url: 'https://github.com' },
  { name: 'WhatsApp', url: 'https://web.whatsapp.com' },
  { name: 'DeepSeek', url: 'https://chat.deepseek.com' },
  { name: 'YouTube', url: 'https://youtube.com' }
]

export const OmniboxBar: React.FC<OmniboxBarProps> = ({
  currentUrl,
  activeCompany,
  companies,
  activeProfile,
  profiles,
  onNavigate,
  onGoBack,
  onGoForward,
  onReload,
  onSelectCompany,
  onCreateCompany,
  onSelectProfile,
  onToggleRightSidebar,
  onToggleFullScreen,
  onOpenObservability,
  isFullScreen
}) => {
  const [inputValue, setInputValue] = useState(currentUrl || '')

  useEffect(() => {
    setInputValue(currentUrl || '')
  }, [currentUrl])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      const trimmed = inputValue.trim()
      if (!trimmed) return

      let targetUrl = trimmed
      const isUrl =
        /^https?:\/\//i.test(trimmed) ||
        /^localhost(:[0-9]+)?/i.test(trimmed) ||
        /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/i.test(trimmed)

      if (isUrl) {
        if (!/^https?:\/\//i.test(trimmed)) {
          targetUrl = `https://${trimmed}`
        }
      } else {
        // Search query
        targetUrl = `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`
      }

      onNavigate(targetUrl)
    }
  }

  return (
    <div className="flex flex-col bg-[#11131A] border-b border-[#2A2F3D] select-none text-slate-200">
      {/* Top Chrome Row (Back/Fwd, Omnibox, ScopeAvatar, Actions) */}
      <div className="flex items-center gap-2 px-3 py-1.5 h-11">
        {/* Navigation Buttons */}
        <div className="flex items-center gap-1 text-slate-400">
          <button
            type="button"
            onClick={onGoBack}
            className="p-1.5 rounded-lg hover:text-slate-100 hover:bg-[#1E222D] transition-colors"
            title="Go Back"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onGoForward}
            className="p-1.5 rounded-lg hover:text-slate-100 hover:bg-[#1E222D] transition-colors"
            title="Go Forward"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onReload}
            className="p-1.5 rounded-lg hover:text-slate-100 hover:bg-[#1E222D] transition-colors"
            title="Reload Page (Ctrl+R)"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </button>
        </div>

        {/* Smart Omnibox URL / Search Bar */}
        <div className="flex-1 relative mx-2">
          <div className="flex items-center w-full px-3 py-1.5 rounded-lg bg-[#0C0D11] border border-[#2A2F3D] focus-within:border-[#FF5500] focus-within:ring-1 focus-within:ring-[#FF5500] transition-all">
            <svg className="w-3.5 h-3.5 text-slate-500 mr-2 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search Google or type a URL (e.g. claude.ai)..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-500 focus:outline-none font-mono"
            />
            {inputValue && (
              <button
                type="button"
                onClick={() => setInputValue('')}
                className="text-slate-500 hover:text-slate-300 ml-1 text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Scope Avatar Dropdown Menu (Company & Profile Switcher) */}
        <div className="shrink-0">
          <ScopeAvatarMenu
            activeCompany={activeCompany}
            companies={companies}
            activeProfile={activeProfile}
            profiles={profiles}
            onSelectCompany={onSelectCompany}
            onCreateCompany={onCreateCompany}
            onSelectProfile={onSelectProfile}
            onOpenObservability={onOpenObservability}
          />
        </div>

        {/* Right Tools Controls */}
        <div className="flex items-center gap-1 shrink-0 text-slate-400">
          <button
            type="button"
            onClick={onToggleFullScreen}
            className={`p-1.5 rounded-lg hover:text-slate-100 hover:bg-[#1E222D] transition-colors ${
              isFullScreen ? 'text-[#FF5500]' : ''
            }`}
            title="Toggle 100% Full-Screen Browsing (Ctrl+B)"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={onToggleRightSidebar}
            className="p-1.5 rounded-lg hover:text-slate-100 hover:bg-[#1E222D] transition-colors"
            title="Toggle Right AI & Tools Strip"
          >
            <svg className="w-4 h-4 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Bookmarks Bar (Matching Image 4) */}
      <div className="flex items-center gap-1.5 px-3 py-1 bg-[#0E1017] border-t border-[#2A2F3D]/50 text-[11px] overflow-x-auto no-scrollbar">
        <span className="text-slate-500 font-medium px-1 flex items-center gap-1">
          <svg className="w-3 h-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
            <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
          </svg>
          Bookmarks:
        </span>
        {DEFAULT_BOOKMARKS.map((bm) => (
          <button
            key={bm.name}
            type="button"
            onClick={() => onNavigate(bm.url)}
            className="flex items-center gap-1 px-2 py-0.5 rounded text-slate-300 hover:text-white hover:bg-[#161922] transition-colors whitespace-nowrap"
          >
            <span>{bm.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
