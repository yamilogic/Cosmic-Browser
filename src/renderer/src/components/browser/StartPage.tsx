import React, { useState } from 'react'

interface StartPageProps {
  onNavigate: (url: string) => void
  onOpenCreateCard?: () => void
}

interface SpeedDialItem {
  id: string
  name: string
  url: string
  iconColor: string
  bgColor: string
  initials: string
}

const SPEED_DIAL_ITEMS: SpeedDialItem[] = [
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai',
    iconColor: '#D97706',
    bgColor: 'rgba(217, 119, 6, 0.15)',
    initials: 'Cl'
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com',
    iconColor: '#10B981',
    bgColor: 'rgba(16, 185, 129, 0.15)',
    initials: 'GPT'
  },
  {
    id: 'github',
    name: 'GitHub',
    url: 'https://github.com',
    iconColor: '#F8FAFC',
    bgColor: 'rgba(248, 250, 252, 0.15)',
    initials: 'GH'
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Web',
    url: 'https://web.whatsapp.com',
    iconColor: '#22C55E',
    bgColor: 'rgba(34, 197, 94, 0.15)',
    initials: 'WA'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com',
    iconColor: '#3B82F6',
    bgColor: 'rgba(59, 130, 246, 0.15)',
    initials: 'DS'
  },
  {
    id: 'youtube',
    name: 'YouTube',
    url: 'https://youtube.com',
    iconColor: '#EF4444',
    bgColor: 'rgba(239, 68, 68, 0.15)',
    initials: 'YT'
  },
  {
    id: 'slack',
    name: 'Slack',
    url: 'https://app.slack.com',
    iconColor: '#A855F7',
    bgColor: 'rgba(168, 85, 247, 0.15)',
    initials: 'SL'
  },
  {
    id: 'teams',
    name: 'Microsoft Teams',
    url: 'https://teams.microsoft.com',
    iconColor: '#6366F1',
    bgColor: 'rgba(99, 102, 241, 0.15)',
    initials: 'MS'
  }
]

export const StartPage: React.FC<StartPageProps> = ({ onNavigate, onOpenCreateCard }) => {
  const [query, setQuery] = useState('')

  const handleSearchSubmit = (e: React.FormEvent): void => {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return

    if (/^https?:\/\//i.test(trimmed) || /^[a-zA-Z0-9-]+\.[a-zA-Z0-9-]+/i.test(trimmed)) {
      onNavigate(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`)
    } else {
      onNavigate(`https://www.google.com/search?q=${encodeURIComponent(trimmed)}`)
    }
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-gradient-to-b from-[#0A0B0E] via-[#0E1017] to-[#11131A] text-slate-100 overflow-y-auto min-h-full">
      {/* Brand Header */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#FF5500] via-[#FF7700] to-[#FFAA00] flex items-center justify-center shadow-[0_0_30px_rgba(255,85,0,0.3)] mb-4">
          <svg className="w-9 h-9 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
            />
          </svg>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
          Cosmic Browser
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Brave-Style Shell • Isolated Multi-Partitions • Undetected C++ Traffic Monitor
        </p>
      </div>

      {/* Centered Search Bar (Matching Image 6) */}
      <form onSubmit={handleSearchSubmit} className="w-full max-w-xl mb-10">
        <div className="relative flex items-center w-full px-4 py-3.5 rounded-2xl bg-[#161922] border border-[#2A2F3D] shadow-xl focus-within:border-[#FF5500] focus-within:ring-2 focus-within:ring-[#FF5500]/20 transition-all">
          <svg className="w-5 h-5 text-slate-400 mr-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder="Search with Google or enter address"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-slate-400 hover:text-white text-xs px-2"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {/* Speed Dial Grid (Matching Image 6) */}
      <div className="w-full max-w-2xl mb-12">
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Speed Dial Shortcuts
          </h2>
          {onOpenCreateCard && (
            <button
              type="button"
              onClick={onOpenCreateCard}
              className="text-xs text-[#FF5500] hover:text-[#FFA040] font-medium transition-colors"
            >
              + New Project Card
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-4">
          {SPEED_DIAL_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.url)}
              className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#161922] border border-[#2A2F3D] hover:border-[#FF5500]/50 hover:bg-[#1E222D] hover:scale-[1.02] transition-all group shadow-md"
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm shadow-inner mb-2 group-hover:shadow-[0_0_15px_rgba(255,85,0,0.2)] transition-shadow"
                style={{ backgroundColor: item.bgColor, color: item.iconColor }}
              >
                {item.initials}
              </div>
              <span className="text-xs font-medium text-slate-200 group-hover:text-white truncate max-w-[100px]">
                {item.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Feature Highlights Footer */}
      <div className="flex items-center gap-6 text-xs text-slate-500 border-t border-[#2A2F3D]/40 pt-4">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Passive C++ Network Interceptor</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-sky-400" />
          <span>Zero-DOM Bot Shield Protection</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-violet-400" />
          <span>Full-Screen Toggle (Ctrl+B)</span>
        </span>
      </div>
    </div>
  )
}
