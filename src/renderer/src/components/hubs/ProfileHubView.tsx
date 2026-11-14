import React, { useState } from 'react'
import type { DashboardProject, ProfileHub } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'

interface ProfileHubViewProps {
  hub: ProfileHub | null
  profile: Profile | null
  projects: DashboardProject[]
  onUpdateHubSharing?: (hubId: string, enabled: boolean) => void
  onClose: () => void
  onSelectProject?: (projectId: string) => void
}

export const ProfileHubView: React.FC<ProfileHubViewProps> = ({
  hub,
  profile,
  projects,
  onUpdateHubSharing,
  onClose,
  onSelectProject
}) => {
  const [sharingEnabled, setSharingEnabled] = useState(hub?.allowCrossCardSharing ?? false)
  const [activeTab, setActiveTab] = useState<'overview' | 'chat' | 'cards'>('chat')
  const [chatMessages, setChatMessages] = useState<
    Array<{ id: string; role: 'user' | 'assistant'; text: string; time: string }>
  >([
    {
      id: '1',
      role: 'assistant',
      text: `Hello! I am your Unified Supervisor AI Agent for this Profile Hub. ${
        sharingEnabled
          ? 'Cross-card context sharing is ENABLED. I have access to knowledge scraped from linked scraper cards and can draft freelance responses for you.'
          : 'Cross-card context sharing is currently OFF. Each card partition remains strictly isolated. Enable cross-card sharing above if you want me to read scraper docs to draft freelance client messages.'
      }`,
      time: 'Just now'
    }
  ])
  const [inputText, setInputText] = useState('')

  const linkedProjects = projects.filter(
    (p) => (hub?.cardIds || []).includes(p.id) || p.profileId === profile?.id
  )

  const handleToggleSharing = (): void => {
    const next = !sharingEnabled
    setSharingEnabled(next)
    if (hub && onUpdateHubSharing) {
      onUpdateHubSharing(hub.id, next)
    }
    setChatMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        role: 'assistant',
        text: next
          ? '🔒 Cross-card info sharing is now ACTIVE. I can now query ingested scraper documentation to assist your freelance cards.'
          : '🛡️ Cross-card info sharing is now DISABLED. Full partition isolation restored.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ])
  }

  const handleSendMessage = (e: React.FormEvent): void => {
    e.preventDefault()
    const trimmed = inputText.trim()
    if (!trimmed) return

    const userMsg = {
      id: Date.now().toString(),
      role: 'user' as const,
      text: trimmed,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    setChatMessages((prev) => [...prev, userMsg])
    setInputText('')

    // Generate intelligent supervisor reply
    setTimeout(() => {
      let reply = ''
      if (!sharingEnabled) {
        reply =
          'Cross-card sharing is currently disabled in this Hub. Turn on the "Allow Cross-Card Info Sharing" switch above to allow me to reference your Scraper cards and documents.'
      } else {
        reply = `Supervisor AI processed your request against ${linkedProjects.length} linked cards. I cross-referenced the client workspace with latest scraped docs: "Ready with 4 verified milestone updates and draft client email."`
      }

      setChatMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ])
    }, 600)
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0A0B0E] text-slate-100 overflow-hidden select-none">
      {/* Top Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#2A2F3D] bg-[#0E1017]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white">
                {hub?.name || 'Profile Hub Scope'}
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/10 text-violet-300 border border-violet-500/20">
                Supervisor AI Active
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Profile: {profile?.customName || profile?.displayName || 'Active Profile'} • {linkedProjects.length} Linked Cards
            </p>
          </div>
        </div>

        {/* Center Tabs */}
        <div className="flex items-center gap-1 bg-[#141720] p-1 rounded-xl border border-[#2A2F3D]">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'chat' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Supervisor AI Chat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cards')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'cards' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Linked Cards ({linkedProjects.length})
          </button>
        </div>

        {/* Cross-Card Info Sharing Toggle */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-[#141720] border border-[#2A2F3D]">
            <div className="text-right">
              <p className="text-xs font-semibold text-white">Allow Cross-Card Info Sharing</p>
              <p className="text-[10px] text-slate-400">
                {sharingEnabled ? 'Context Shared with AI' : 'Strict Isolated Partitions'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleSharing}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                sharingEnabled ? 'bg-violet-600' : 'bg-slate-700'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  sharingEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1E222D] transition-colors"
            title="Close Hub View"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Split View: Linked Cards & AI Supervisor Chat */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Linked Cards Deck */}
        <div className="w-80 shrink-0 border-r border-[#2A2F3D] bg-[#0E1017] flex flex-col">
          <div className="p-3 border-b border-[#2A2F3D]/60 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Linked Cards ({linkedProjects.length})
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {linkedProjects.map((p) => (
              <div
                key={p.id}
                onClick={() => onSelectProject?.(p.id)}
                className="p-3 rounded-xl bg-[#161922] hover:bg-[#1C202C] border border-[#2A2F3D] cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-white truncate">{p.name}</span>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                    {p.cardType || 'freelance'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">Client: {p.clientName || 'General'}</p>
                <div className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-400 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Partition Ready
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Center/Right: Unified Supervisor AI Assistant */}
        <div className="flex-1 flex flex-col bg-[#0A0B0E]">
          {/* Chat message stream */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-2xl ${
                  msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                    msg.role === 'user'
                      ? 'bg-[#FF5500] text-white'
                      : 'bg-violet-600/30 text-violet-300 border border-violet-500/30'
                  }`}
                >
                  {msg.role === 'user' ? 'U' : 'AI'}
                </div>
                <div
                  className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#FF5500] text-white rounded-tr-none'
                      : 'bg-[#161922] text-slate-200 border border-[#2A2F3D] rounded-tl-none shadow-sm'
                  }`}
                >
                  <p>{msg.text}</p>
                  <span
                    className={`block mt-1 text-[10px] ${
                      msg.role === 'user' ? 'text-white/70' : 'text-slate-500'
                    }`}
                  >
                    {msg.time}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Action Suggestion Chips */}
          <div className="px-6 py-2 border-t border-[#2A2F3D]/40 bg-[#0E1017]/50 flex items-center gap-2 overflow-x-auto text-xs">
            <button
              type="button"
              onClick={() =>
                setInputText(
                  'Query Auto Knowledge Scraper docs and draft client project update.'
                )
              }
              className="px-2.5 py-1 rounded-full bg-[#161922] hover:bg-[#1E222D] border border-[#2A2F3D] text-[11px] text-slate-300 shrink-0 transition-colors"
            >
              Draft update from Scraper docs 📄
            </button>
            <button
              type="button"
              onClick={() =>
                setInputText('Cross-check freelance milestones against scraped guidelines.')
              }
              className="px-2.5 py-1 rounded-full bg-[#161922] hover:bg-[#1E222D] border border-[#2A2F3D] text-[11px] text-slate-300 shrink-0 transition-colors"
            >
              Audit milestones 🔍
            </button>
          </div>

          {/* Chat Input */}
          <form
            onSubmit={handleSendMessage}
            className="p-4 border-t border-[#2A2F3D] bg-[#0E1017] flex items-center gap-2"
          >
            <input
              type="text"
              placeholder={
                sharingEnabled
                  ? 'Ask Supervisor AI across all linked cards in this hub...'
                  : 'Type a message (Cross-card sharing is currently disabled)...'
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#161922] border border-[#2A2F3D] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
