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

export const StartPage: React.FC<StartPageProps> = ({ onNavigate }) => {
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
    <div className="cosmic-start-page">
      {/* Brand Header */}
      <div className="cosmic-start-logo">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
          />
        </svg>
      </div>

      <h1 className="cosmic-start-title">Cosmic Browser</h1>
      <p className="cosmic-start-subtitle">
        Brave Shell • Chrome Profile Isolation • Undetected C++ Traffic Monitor
      </p>

      {/* Centered Google Search Box */}
      <form onSubmit={handleSearchSubmit} className="cosmic-start-search-box">
        <svg
          className="cosmic-icon-sm"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#727A8C"
          style={{ marginRight: '10px' }}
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
          placeholder="Search with Google or enter web address"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="cosmic-omnibox-input"
          style={{ fontSize: '14px' }}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="cosmic-omnibox-clear"
          >
            Clear
          </button>
        )}
      </form>

      {/* Speed Dial Grid (Claude, ChatGPT, WhatsApp, GitHub, etc.) */}
      <div className="cosmic-speed-dial-grid">
        {SPEED_DIAL_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.url)}
            className="cosmic-speed-dial-tile"
            title={`Open ${item.name}`}
          >
            <div
              className="cosmic-speed-dial-icon"
              style={{
                backgroundColor: item.bgColor,
                color: item.iconColor,
                border: `1px solid ${item.iconColor}40`
              }}
            >
              {item.initials}
            </div>
            <span className="cosmic-speed-dial-label">{item.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
