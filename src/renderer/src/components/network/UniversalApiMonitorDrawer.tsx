import React, { useState, useEffect, useRef } from 'react'
import type {
  InterceptedHttpRequest,
  ExtractedAuthTokens,
  NetworkTrafficFilter
} from '../../../../shared/network-contract'

interface UniversalApiMonitorDrawerProps {
  isOpen: boolean
  partitionKey: string
  initialTab?: 'apis' | 'logs' | 'auth'
  onClose: () => void
}

export const UniversalApiMonitorDrawer: React.FC<UniversalApiMonitorDrawerProps> = ({
  isOpen,
  partitionKey,
  initialTab = 'apis',
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'apis' | 'logs' | 'auth'>(initialTab)
  const [requests, setRequests] = useState<InterceptedHttpRequest[]>([])
  const [tokens, setTokens] = useState<ExtractedAuthTokens | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [onlyPolling, setOnlyPolling] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [dockPosition, setDockPosition] = useState<'bottom' | 'right'>('bottom')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab)
    }
  }, [initialTab])

  // Periodic poll of passive network buffer
  useEffect(() => {
    if (!isOpen || !partitionKey) return

    let cancelled = false
    const fetchTraffic = async (): Promise<void> => {
      try {
        const filter: NetworkTrafficFilter = {
          method: selectedMethod !== 'ALL' ? selectedMethod : undefined,
          searchQuery: searchQuery.trim() || undefined,
          onlyPolling: onlyPolling || undefined,
          limit: 150
        }
        const [traffic, authTokens] = await Promise.all([
          window.api.network.getRequests(partitionKey, filter),
          window.api.network.getTokens(partitionKey)
        ])
        if (!cancelled) {
          setRequests(traffic)
          setTokens(authTokens)
        }
      } catch {
        // ignore in background
      }
    }

    void fetchTraffic()
    const interval = setInterval(fetchTraffic, 1000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [isOpen, partitionKey, selectedMethod, searchQuery, onlyPolling])

  const handleCopy = (text: string, keyName: string): void => {
    void navigator.clipboard.writeText(text)
    setCopiedKey(keyName)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const handleClear = async (): Promise<void> => {
    if (!partitionKey) return
    await window.api.network.clear(partitionKey)
    setRequests([])
  }

  if (!isOpen) return null

  const getMethodBadgeClass = (method: string): string => {
    switch (method.toUpperCase()) {
      case 'GET':
        return 'text-sky-400 bg-sky-500/10 border-sky-500/20'
      case 'POST':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
      case 'PUT':
      case 'PATCH':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20'
      case 'DELETE':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/20'
      default:
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20'
    }
  }

  return (
    <div
      className={`fixed z-40 bg-[#11131A] border-[#2A2F3D] shadow-2xl flex flex-col text-slate-200 transition-all duration-200 ${
        dockPosition === 'bottom'
          ? 'bottom-0 left-0 right-0 h-80 border-t'
          : 'top-0 right-0 bottom-0 w-[540px] border-l'
      }`}
    >
      {/* Top Header & Tabs Bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#2A2F3D] bg-[#0E1017]">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Passive Network Inspector</span>
          </div>

          <div className="flex items-center gap-1 ml-4 bg-[#161922] p-0.5 rounded-lg border border-[#2A2F3D]">
            <button
              type="button"
              onClick={() => setActiveTab('apis')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'apis' ? 'bg-[#FF5500] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ⚡ Live APIs ({requests.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'logs' ? 'bg-[#FF5500] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              📜 Activity Logs
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('auth')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'auth' ? 'bg-[#FF5500] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🔑 Auth & Tokens
            </button>
          </div>
        </div>

        {/* Action Controls & Dock Toggle */}
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleClear}
            className="px-2.5 py-1 rounded-md bg-[#161922] hover:bg-[#1E222D] border border-[#2A2F3D] text-slate-400 hover:text-slate-200"
            title="Clear Traffic"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setDockPosition(dockPosition === 'bottom' ? 'right' : 'bottom')}
            className="px-2 py-1 rounded-md bg-[#161922] hover:bg-[#1E222D] border border-[#2A2F3D] text-slate-400 hover:text-slate-200"
            title={`Dock to ${dockPosition === 'bottom' ? 'Right' : 'Bottom'}`}
          >
            {dockPosition === 'bottom' ? '⬔ Right' : '⬓ Bottom'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-[#1E222D]"
            title="Close Drawer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Filter Strip (for APIs tab) */}
      {activeTab === 'apis' && (
        <div className="flex items-center gap-3 px-4 py-2 bg-[#13161F] border-b border-[#2A2F3D] text-xs">
          <input
            type="text"
            placeholder="Filter URLs or paths..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-2.5 py-1 rounded bg-[#0C0D11] border border-[#2A2F3D] text-slate-200 placeholder-slate-500 w-64 focus:outline-none focus:ring-1 focus:ring-[#FF5500]"
          />

          <div className="flex items-center gap-1">
            <span className="text-slate-400 text-[11px]">Method:</span>
            {['ALL', 'GET', 'POST', 'PUT', 'DELETE'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedMethod(m)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  selectedMethod === m
                    ? 'bg-[#1E222D] text-white border border-[#2A2F3D]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1.5 cursor-pointer ml-auto text-slate-400 hover:text-slate-200 select-none">
            <input
              type="checkbox"
              checked={onlyPolling}
              onChange={(e) => setOnlyPolling(e.target.checked)}
              className="rounded bg-[#0C0D11] border-[#2A2F3D] text-[#FF5500] focus:ring-[#FF5500]"
            />
            <span>Only Polling (Auto-Repeat)</span>
          </label>
        </div>
      )}

      {/* Tab 1: Live APIs Table */}
      {activeTab === 'apis' && (
        <div className="flex-1 overflow-auto p-2" ref={scrollRef}>
          {requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 text-xs">
              <p>No network traffic captured yet for this partition.</p>
              <p className="text-[11px] mt-1 text-slate-600">
                Browse any page or log in — all HTTP requests will stream here passively.
              </p>
            </div>
          ) : (
            <div className="w-full text-xs font-mono">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#2A2F3D] text-slate-400 text-[11px]">
                    <th className="py-1.5 px-2">Method</th>
                    <th className="py-1.5 px-2">Status</th>
                    <th className="py-1.5 px-2">Host & Endpoint</th>
                    <th className="py-1.5 px-2">Duration</th>
                    <th className="py-1.5 px-2">Tags</th>
                    <th className="py-1.5 px-2 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2F3D]/40">
                  {requests.map((req) => (
                    <tr key={req.id} className="hover:bg-[#161922]/80 transition-colors">
                      <td className="py-1 px-2 whitespace-nowrap">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${getMethodBadgeClass(
                            req.method
                          )}`}
                        >
                          {req.method}
                        </span>
                      </td>
                      <td className="py-1 px-2 whitespace-nowrap">
                        {req.statusCode ? (
                          <span
                            className={
                              req.statusCode < 400
                                ? 'text-emerald-400'
                                : req.statusCode < 500
                                  ? 'text-amber-400'
                                  : 'text-rose-400'
                            }
                          >
                            {req.statusCode}
                          </span>
                        ) : (
                          <span className="text-slate-500">-</span>
                        )}
                      </td>
                      <td className="py-1 px-2 max-w-md truncate" title={req.url}>
                        <span className="text-slate-400">{req.hostname}</span>
                        <span className="text-slate-200">{req.pathname}</span>
                      </td>
                      <td className="py-1 px-2 text-slate-400 whitespace-nowrap">
                        {req.durationMs !== undefined ? `${req.durationMs}ms` : '-'}
                      </td>
                      <td className="py-1 px-2 whitespace-nowrap">
                        {req.isPolling && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            🔄 Polling ({req.pollIntervalSeconds}s)
                          </span>
                        )}
                      </td>
                      <td className="py-1 px-2 text-right text-slate-500 whitespace-nowrap">
                        {new Date(req.timestamp).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Activity Logs Stream */}
      {activeTab === 'logs' && (
        <div className="flex-1 overflow-auto p-4 space-y-2 font-mono text-xs">
          {requests.map((req) => (
            <div key={req.id} className="flex items-start gap-3 p-2 rounded bg-[#0C0D11] border border-[#2A2F3D]">
              <span className="text-slate-500 text-[11px]">
                {new Date(req.timestamp).toLocaleTimeString()}
              </span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${getMethodBadgeClass(req.method)}`}>
                {req.method}
              </span>
              <div className="flex-1 overflow-hidden">
                <p className="text-slate-200 break-all">{req.url}</p>
                <div className="flex items-center gap-4 text-[11px] text-slate-500 mt-1">
                  <span>Status: {req.statusCode || 'N/A'}</span>
                  <span>Latency: {req.durationMs ? `${req.durationMs}ms` : 'instant'}</span>
                  {req.isPolling && <span className="text-indigo-400">Recurring poll active</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Auth & Tokens Vault */}
      {activeTab === 'auth' && (
        <div className="flex-1 overflow-auto p-5 space-y-4">
          <p className="text-xs text-slate-400">
            Auth headers and tokens automatically captured from background requests without DOM modification.
          </p>

          <div className="space-y-3">
            {/* Bearer Token */}
            <div className="p-3 rounded-lg bg-[#0C0D11] border border-[#2A2F3D]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Authorization: Bearer Token</span>
                {tokens?.bearerToken && (
                  <button
                    type="button"
                    onClick={() => handleCopy(tokens.bearerToken!, 'bearer')}
                    className="text-xs text-[#FF5500] hover:text-[#FFA040]"
                  >
                    {copiedKey === 'bearer' ? '✓ Copied' : 'Copy'}
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs font-mono text-slate-400 break-all bg-[#161922] p-2 rounded border border-[#2A2F3D]/60">
                {tokens?.bearerToken || 'No Bearer token captured yet'}
              </p>
            </div>

            {/* Slack xoxc- Token */}
            {tokens?.slackClientToken && (
              <div className="p-3 rounded-lg bg-[#0C0D11] border border-[#2A2F3D]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Slack Client Token (xoxc-)</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(tokens.slackClientToken!, 'xoxc')}
                    className="text-xs text-[#FF5500] hover:text-[#FFA040]"
                  >
                    {copiedKey === 'xoxc' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 text-xs font-mono text-emerald-400 break-all bg-[#161922] p-2 rounded border border-[#2A2F3D]/60">
                  {tokens.slackClientToken}
                </p>
              </div>
            )}

            {/* Slack xoxd- Cookie */}
            {tokens?.slackCookie && (
              <div className="p-3 rounded-lg bg-[#0C0D11] border border-[#2A2F3D]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Slack Session Cookie (xoxd-)</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(tokens.slackCookie!, 'xoxd')}
                    className="text-xs text-[#FF5500] hover:text-[#FFA040]"
                  >
                    {copiedKey === 'xoxd' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 text-xs font-mono text-emerald-400 break-all bg-[#161922] p-2 rounded border border-[#2A2F3D]/60">
                  {tokens.slackCookie}
                </p>
              </div>
            )}

            {/* Session Cookie */}
            {tokens?.sessionCookie && (
              <div className="p-3 rounded-lg bg-[#0C0D11] border border-[#2A2F3D]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Session Cookie</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(tokens.sessionCookie!, 'session')}
                    className="text-xs text-[#FF5500] hover:text-[#FFA040]"
                  >
                    {copiedKey === 'session' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 text-xs font-mono text-sky-400 break-all bg-[#161922] p-2 rounded border border-[#2A2F3D]/60">
                  {tokens.sessionCookie}
                </p>
              </div>
            )}

            {/* API Key */}
            {tokens?.apiKey && (
              <div className="p-3 rounded-lg bg-[#0C0D11] border border-[#2A2F3D]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">API Key</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(tokens.apiKey!, 'apiKey')}
                    className="text-xs text-[#FF5500] hover:text-[#FFA040]"
                  >
                    {copiedKey === 'apiKey' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 text-xs font-mono text-amber-400 break-all bg-[#161922] p-2 rounded border border-[#2A2F3D]/60">
                  {tokens.apiKey}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
