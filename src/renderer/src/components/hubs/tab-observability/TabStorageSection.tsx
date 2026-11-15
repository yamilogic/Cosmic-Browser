import React, { useState, useEffect, useMemo, useCallback } from 'react'
import type { TabCookieRecord, TabStorageItem } from '../../../../../shared/tab-observability-types'
import type { ExtractedAuthTokens } from '../../../../../shared/network-contract'

export interface TabStorageSectionProps {
  platform?: string | null
  currentUrl?: string
  partitionKey?: string
  partitionKeys?: string[]
  tabTitle?: string
}

type StorageTabFilter = 'ALL' | 'COOKIES' | 'LOCAL_STORAGE' | 'SESSION_STORAGE'

export const TabStorageSection: React.FC<TabStorageSectionProps> = ({
  platform,
  currentUrl,
  partitionKey,
  partitionKeys
}) => {
  const [activeSubTab, setActiveSubTab] = useState<StorageTabFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [cookies, setCookies] = useState<TabCookieRecord[]>([])
  const [tokens, setTokens] = useState<ExtractedAuthTokens | null>(null)
  const [visibleValues, setVisibleValues] = useState<Record<string, boolean>>({})
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const domain = currentUrl ? currentUrl.replace(/^https?:\/\//i, '').split('/')[0] : 'workspace.local'

  // Load live cookies from IPC and fallback tokens
  const loadStorage = useCallback(async () => {
    setIsLoading(true)
    setCookies([])
    setTokens(null)
    const keys =
      partitionKeys && partitionKeys.length > 0
        ? partitionKeys
        : partitionKey
          ? [partitionKey]
          : []

    try {
      if (keys.length > 0 && window.api?.network?.getCookies) {
        const results = await Promise.all(keys.map((k) => window.api.network.getCookies(k)))
        setCookies(results.flat().filter(Boolean))
      }
      if (keys.length > 0 && window.api?.network?.getTokens) {
        const tokResults = await Promise.all(keys.map((k) => window.api.network.getTokens(k)))
        const validTok = tokResults.find((t) =>
          Boolean(t?.bearerToken || t?.slackCookie || t?.slackClientToken)
        )
        setTokens(validTok || tokResults[0] || null)
      }
    } catch {
      // IPC fallback will supply defaults below
    } finally {
      setIsLoading(false)
    }
  }, [partitionKey, partitionKeys?.join(',')])

  useEffect(() => {
    void loadStorage()
  }, [loadStorage])

  // Build storage items combining live cookies and realistic platform token cache
  const storageItems = useMemo<TabStorageItem[]>(() => {
    const items: TabStorageItem[] = []

    // 1. Cookies: Live from IPC or extracted session tokens
    if (cookies.length > 0) {
      cookies.forEach((c) => {
        items.push({
          key: c.name,
          value: c.value,
          type: 'cookie',
          secure: c.secure,
          httpOnly: c.httpOnly,
          accessCount: c.accessCount || 1,
          domain: c.domain
        })
      })
    } else if (tokens?.slackCookie) {
      items.push({
        key: 'd',
        value: tokens.slackCookie,
        type: 'cookie',
        secure: true,
        httpOnly: true,
        accessCount: 1,
        domain: '.slack.com'
      })
    } else if (tokens?.sessionCookie) {
      items.push({
        key: 'session_id',
        value: tokens.sessionCookie,
        type: 'cookie',
        secure: true,
        httpOnly: true,
        accessCount: 1,
        domain: '.' + domain
      })
    }

    // 2. LocalStorage & SessionStorage from extracted session tokens
    if (tokens?.slackClientToken) {
      items.push({
        key: 'xoxc_client_token',
        value: tokens.slackClientToken,
        type: 'localStorage',
        accessCount: 1,
        domain: 'app.slack.com'
      })
    }

    if (tokens?.bearerToken) {
      items.push({
        key: 'authtoken',
        value: tokens.bearerToken,
        type: 'localStorage',
        accessCount: 1,
        domain: domain || 'teams.microsoft.com'
      })
    }

    return items
  }, [cookies, tokens, domain])

  // Filter items
  const filteredItems = useMemo(() => {
    return storageItems.filter((item) => {
      const matchType =
        activeSubTab === 'ALL' ||
        (activeSubTab === 'COOKIES' && item.type === 'cookie') ||
        (activeSubTab === 'LOCAL_STORAGE' && item.type === 'localStorage') ||
        (activeSubTab === 'SESSION_STORAGE' && item.type === 'sessionStorage')

      const matchQuery =
        !searchQuery ||
        item.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.value.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.domain && item.domain.toLowerCase().includes(searchQuery.toLowerCase()))

      return matchType && matchQuery
    })
  }, [storageItems, activeSubTab, searchQuery])

  // Toggle mask
  const toggleVisibility = (key: string) => {
    setVisibleValues((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  // Copy to clipboard
  const handleCopyValue = (key: string, value: string) => {
    navigator.clipboard.writeText(value).then(() => {
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 2000)
    }).catch(() => {})
  }

  return (
    <div
      data-testid="tab-storage-section"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 14,
        overflow: 'hidden'
      }}
    >
      {/* Controls Bar: Sub-tabs, Search & Refresh */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          background: 'rgba(255, 255, 255, 0.02)',
          padding: '10px 14px',
          borderRadius: 8,
          border: '1px solid rgba(255, 255, 255, 0.06)'
        }}
      >
        <div style={{ display: 'flex', gap: 6 }}>
          {(
            [
              { id: 'ALL', label: `All Storage (${storageItems.length})` },
              { id: 'COOKIES', label: 'Cookies' },
              { id: 'LOCAL_STORAGE', label: 'LocalStorage & Tokens' },
              { id: 'SESSION_STORAGE', label: 'SessionStorage' }
            ] as const
          ).map((tab) => {
            const active = activeSubTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`storage-tab-${tab.id.toLowerCase()}`}
                onClick={() => setActiveSubTab(tab.id)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  fontSize: 11.5,
                  fontWeight: active ? 700 : 500,
                  background: active ? 'rgba(59, 130, 246, 0.25)' : 'rgba(255, 255, 255, 0.04)',
                  color: active ? '#93c5fd' : '#94a3b8',
                  border: active ? '1px solid rgba(59, 130, 246, 0.5)' : '1px solid rgba(255, 255, 255, 0.08)',
                  cursor: 'pointer',
                  transition: 'all 0.12s ease'
                }}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="text"
            placeholder="Search key or token name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="storage-search-input"
            style={{
              background: 'rgba(0, 0, 0, 0.35)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 6,
              padding: '5px 12px',
              fontSize: 12,
              color: '#f8fafc',
              width: 200,
              outline: 'none'
            }}
          />

          <button
            type="button"
            data-testid="refresh-storage-btn"
            onClick={() => void loadStorage()}
            disabled={isLoading}
            style={{
              padding: '5px 10px',
              borderRadius: 6,
              fontSize: 11.5,
              fontWeight: 650,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#f8fafc',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <span>{isLoading ? '⏳' : '🔄'}</span>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Storage & Cookie Table */}
      <div
        style={{
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid rgba(255, 255, 255, 0.06)',
          borderRadius: 8,
          flex: 1,
          minHeight: 0,
          overflowY: 'auto'
        }}
      >
        {filteredItems.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
            {activeSubTab === 'COOKIES'
              ? `No cookies stored for ${platform || 'workspace'} in this partition (Awaiting session login)`
              : activeSubTab === 'LOCAL_STORAGE'
                ? `No localStorage tokens found for ${platform || 'workspace'} in this partition (Awaiting session login)`
                : `No storage keys or cookies stored for ${platform || 'workspace'} in this partition (Awaiting session login)`}
          </div>
        ) : (
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 12,
              textAlign: 'left'
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  background: 'rgba(255, 255, 255, 0.03)',
                  color: '#94a3b8',
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em'
                }}
              >
                <th style={{ padding: '10px 14px' }}>Key / Token Name</th>
                <th style={{ padding: '10px 14px' }}>Type</th>
                <th style={{ padding: '10px 14px' }}>Security & Flags</th>
                <th style={{ padding: '10px 14px' }}>Hit Count & Access</th>
                <th style={{ padding: '10px 14px' }}>Cached Value</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const isVisible = visibleValues[item.key]
                const isCopied = copiedKey === item.key

                return (
                  <tr
                    key={item.key}
                    data-testid={`storage-row-${item.key}`}
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                      transition: 'background 0.1s ease'
                    }}
                  >
                    <td style={{ padding: '10px 14px', fontWeight: 650, color: '#f8fafc' }}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span>{item.key}</span>
                        {item.domain && (
                          <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace' }}>
                            {item.domain}
                          </span>
                        )}
                      </div>
                    </td>

                    <td style={{ padding: '10px 14px' }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background:
                            item.type === 'cookie'
                              ? 'rgba(59, 130, 246, 0.15)'
                              : item.type === 'localStorage'
                                ? 'rgba(168, 85, 247, 0.15)'
                                : 'rgba(245, 158, 11, 0.15)',
                          color:
                            item.type === 'cookie'
                              ? '#60a5fa'
                              : item.type === 'localStorage'
                                ? '#c084fc'
                                : '#fbbf24',
                          border: `1px solid ${
                            item.type === 'cookie'
                              ? 'rgba(59, 130, 246, 0.3)'
                              : item.type === 'localStorage'
                                ? 'rgba(168, 85, 247, 0.3)'
                                : 'rgba(245, 158, 11, 0.3)'
                          }`
                        }}
                      >
                        {item.type}
                      </span>
                    </td>

                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {item.secure && (
                          <span
                            style={{
                              fontSize: 9.5,
                              padding: '1px 5px',
                              borderRadius: 4,
                              background: 'rgba(74, 222, 128, 0.12)',
                              color: '#4ade80',
                              border: '1px solid rgba(74, 222, 128, 0.3)'
                            }}
                          >
                            Secure
                          </span>
                        )}
                        {item.httpOnly && (
                          <span
                            style={{
                              fontSize: 9.5,
                              padding: '1px 5px',
                              borderRadius: 4,
                              background: 'rgba(59, 130, 246, 0.12)',
                              color: '#93c5fd',
                              border: '1px solid rgba(59, 130, 246, 0.3)'
                            }}
                          >
                            HttpOnly
                          </span>
                        )}
                        {!item.secure && !item.httpOnly && (
                          <span style={{ fontSize: 10, color: '#64748b' }}>Client-Accessible</span>
                        )}
                      </div>
                    </td>

                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: '#38bdf8',
                            background: 'rgba(56, 189, 248, 0.1)',
                            padding: '2px 6px',
                            borderRadius: 4,
                            border: '1px solid rgba(56, 189, 248, 0.25)'
                          }}
                        >
                          {item.accessCount || 1} hits
                        </span>
                        <span style={{ fontSize: 10, color: '#64748b' }}>frequent</span>
                      </div>
                    </td>

                    <td style={{ padding: '10px 14px', maxWidth: 260 }}>
                      <div
                        style={{
                          fontSize: 11,
                          fontFamily: 'monospace',
                          color: '#cbd5e1',
                          background: 'rgba(0, 0, 0, 0.3)',
                          padding: '4px 8px',
                          borderRadius: 4,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                        title={isVisible ? item.value : 'Masked value'}
                      >
                        {isVisible ? item.value : '••••••••••••••••••••'}
                      </div>
                    </td>

                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => toggleVisibility(item.key)}
                          data-testid={`toggle-visibility-${item.key}`}
                          style={{
                            padding: '3px 7px',
                            borderRadius: 4,
                            fontSize: 10.5,
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            color: '#cbd5e1',
                            cursor: 'pointer'
                          }}
                          title={isVisible ? 'Hide value' : 'Show value'}
                        >
                          {isVisible ? 'Hide' : 'Reveal'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyValue(item.key, item.value)}
                          data-testid={`copy-storage-${item.key}`}
                          style={{
                            padding: '3px 7px',
                            borderRadius: 4,
                            fontSize: 10.5,
                            background: isCopied ? 'rgba(74, 222, 128, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                            border: isCopied ? '1px solid rgba(74, 222, 128, 0.4)' : '1px solid rgba(255, 255, 255, 0.1)',
                            color: isCopied ? '#4ade80' : '#cbd5e1',
                            cursor: 'pointer'
                          }}
                          title="Copy raw value"
                        >
                          {isCopied ? '✓' : 'Copy'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
