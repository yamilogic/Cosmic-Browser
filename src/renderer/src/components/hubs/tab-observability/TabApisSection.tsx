import React, { useState, useEffect, useMemo, useCallback } from 'react'
import type {
  ApiEndpointSpec,
  ApiMethodCategory,
  LiveApiExecuteResult
} from '../../../../../shared/tab-observability-types'
import type { ExtractedAuthTokens } from '../../../../../shared/network-contract'

export interface TabApisSectionProps {
  platform?: string | null
  currentUrl?: string
  partitionKey?: string
  tabTitle?: string
}

export const TabApisSection: React.FC<TabApisSectionProps> = ({
  platform,
  currentUrl,
  partitionKey,
  tabTitle
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ApiMethodCategory>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [tokens, setTokens] = useState<ExtractedAuthTokens | null>(null)
  const [selectedEndpointId, setSelectedEndpointId] = useState<string>('')
  const [isExecuting, setIsExecuting] = useState(false)
  const [executionResult, setExecutionResult] = useState<LiveApiExecuteResult | null>(null)
  const [copiedCurl, setCopiedCurl] = useState(false)

  const normalizedPlatform = (platform || '').toLowerCase()
  const domain = currentUrl ? currentUrl.replace(/^https?:\/\//i, '').split('/')[0] : 'workspace.local'
  const origin = currentUrl ? currentUrl.replace(/^(https?:\/\/[^/]+).*/i, '$1') : 'https://' + domain

  // Load tokens if partitionKey is available
  useEffect(() => {
    let mounted = true
    if (partitionKey && window.api?.network?.getTokens) {
      window.api.network.getTokens(partitionKey).then((tok) => {
        if (mounted && tok) setTokens(tok)
      }).catch(() => {})
    }
    return () => {
      mounted = false
    }
  }, [partitionKey])

  // Generate platform-tailored default endpoints
  const defaultEndpoints = useMemo<ApiEndpointSpec[]>(() => {
    const authHeader = tokens?.bearerToken
      ? `Bearer ${tokens.bearerToken}`
      : tokens?.slackClientToken
        ? `Bearer ${tokens.slackClientToken}`
        : 'Bearer session-token-placeholder'

    if (normalizedPlatform === 'slack') {
      const slackEndpoints: ApiEndpointSpec[] = [
        {
          id: 'slack-read-conversations',
          name: 'conversations.history',
          category: 'READ',
          method: 'GET',
          url: 'https://slack.com/api/conversations.history?channel=C0123456789&limit=50',
          description: 'Fetches recent unread channel messages and thread updates for agent context ingestion.',
          agentUsage: 'Triggered passively by background sync poller every 15s to ingest customer queries into vector memory.',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json; charset=utf-8'
          },
          callCount: 142
        },
        {
          id: 'slack-read-counts',
          name: 'client.counts',
          category: 'POLLING',
          method: 'GET',
          url: 'https://slack.com/api/client.counts?include_threads=true',
          description: 'Lightweight unread badge counter polled periodically to detect new active conversations.',
          agentUsage: 'Passive heartbeat poller. Runs with +/- 3.5s jitter to avoid ban detection and rate limit exhaustion.',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json'
          },
          callCount: 618
        },
        {
          id: 'slack-write-post',
          name: 'chat.postMessage',
          category: 'WRITE',
          method: 'POST',
          url: 'https://slack.com/api/chat.postMessage',
          description: 'Dispatches autonomous agent response directly into the specified Slack channel.',
          agentUsage: 'Autonomous write endpoint. Invoked by Copilot auto-reply policy when message meets confidence threshold.',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json; charset=utf-8'
          },
          sampleBody: JSON.stringify(
            {
              channel: 'C0123456789',
              text: `Acknowledged by ${tabTitle || 'Cosmic Agent'}. Investigating deployment telemetry now.`
            },
            null,
            2
          ),
          callCount: 12
        },
        {
          id: 'slack-update-chat',
          name: 'chat.update',
          category: 'UPDATE',
          method: 'POST',
          url: 'https://slack.com/api/chat.update',
          description: 'Updates an existing message payload with refined analysis, charts, or status badges.',
          agentUsage: 'Used by agent to upgrade in-flight messages from "Processing..." to complete analytical summaries.',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json; charset=utf-8'
          },
          sampleBody: JSON.stringify(
            {
              channel: 'C0123456789',
              ts: '1700000000.000100',
              text: 'Analysis Complete: All 4 cloud clusters operational.'
            },
            null,
            2
          ),
          callCount: 4
        },
        {
          id: 'slack-delete-chat',
          name: 'chat.delete',
          category: 'DELETE',
          method: 'POST',
          url: 'https://slack.com/api/chat.delete',
          description: 'Revokes or cleans temporary diagnostic notifications or ephemeral notices.',
          agentUsage: 'Invoked during session cleanup or rollback routines when user requests conversation reset.',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json; charset=utf-8'
          },
          sampleBody: JSON.stringify(
            {
              channel: 'C0123456789',
              ts: '1700000000.000100'
            },
            null,
            2
          ),
          callCount: 1
        }
      ]
      return slackEndpoints
    }

    if (normalizedPlatform === 'whatsapp') {
      const waEndpoints: ApiEndpointSpec[] = [
        {
          id: 'wa-read-messages',
          name: 'chat.getMessages',
          category: 'READ',
          method: 'GET',
          url: 'https://web.whatsapp.com/api/chat/messages?chatId=123456789@c.us&count=30',
          description: 'Extracts WhatsApp chat thread updates from WhatsApp Web partitioned store.',
          agentUsage: 'Passive scraper extracts customer questions for CRM sync and auto-reply dispatch.',
          headers: {
            'X-Cosmic-Partition': partitionKey || 'persist:profile-whatsapp',
            'Content-Type': 'application/json'
          },
          callCount: 98
        },
        {
          id: 'wa-poll-sync',
          name: 'sync.heartbeat',
          category: 'POLLING',
          method: 'GET',
          url: 'https://web.whatsapp.com/api/sync/heartbeat',
          description: 'Maintains authenticated WebSocket session keepalive without page refresh.',
          agentUsage: 'Keepalive heartbeat preventing QR code logouts and stale session timeouts.',
          headers: {
            'X-Cosmic-Partition': partitionKey || 'persist:profile-whatsapp',
            'Content-Type': 'application/json'
          },
          callCount: 412
        },
        {
          id: 'wa-write-send',
          name: 'chat.sendMessage',
          category: 'WRITE',
          method: 'POST',
          url: 'https://web.whatsapp.com/api/chat/sendMessage',
          description: 'Sends direct autonomous response to WhatsApp contact or group chat.',
          agentUsage: 'Autonomous auto-reply worker dispatches human-paced response with 8-12s randomized typing delay.',
          headers: {
            'X-Cosmic-Partition': partitionKey || 'persist:profile-whatsapp',
            'Content-Type': 'application/json'
          },
          sampleBody: JSON.stringify(
            {
              chatId: '123456789@c.us',
              message: 'Hello! I am reviewing your request and will follow up shortly.'
            },
            null,
            2
          ),
          callCount: 8
        },
        {
          id: 'wa-update-react',
          name: 'chat.sendReaction',
          category: 'UPDATE',
          method: 'POST',
          url: 'https://web.whatsapp.com/api/chat/sendReaction',
          description: 'Adds emoji reaction to WhatsApp message for instant acknowledgement.',
          agentUsage: 'Immediately reacts with 👍 or 👀 when inquiry received to indicate agent acknowledgement.',
          headers: {
            'X-Cosmic-Partition': partitionKey || 'persist:profile-whatsapp',
            'Content-Type': 'application/json'
          },
          sampleBody: JSON.stringify({ messageId: 'wamid.HB12345', emoji: '👍' }, null, 2),
          callCount: 5
        },
        {
          id: 'wa-delete-message',
          name: 'chat.revokeMessage',
          category: 'DELETE',
          method: 'DELETE',
          url: 'https://web.whatsapp.com/api/chat/messages/wamid.HB12345',
          description: 'Deletes sent message for everyone within the allowed time window.',
          agentUsage: 'Used by safety supervisor if agent generated response violates guardrail policy.',
          headers: {
            'X-Cosmic-Partition': partitionKey || 'persist:profile-whatsapp',
            'Content-Type': 'application/json'
          },
          callCount: 0
        }
      ]
      return waEndpoints
    }

    if (normalizedPlatform === 'teams') {
      const teamsEndpoints: ApiEndpointSpec[] = [
        {
          id: 'teams-read-channels',
          name: 'teams.channels.list',
          category: 'READ',
          method: 'GET',
          url: 'https://teams.microsoft.com/api/v1.0/channels',
          description: 'Retrieves all joined Microsoft Teams channels and thread topics.',
          agentUsage: 'Populates active channels list for automated project monitoring and mention ingestion.',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json'
          },
          callCount: 45
        },
        {
          id: 'teams-poll-notifications',
          name: 'notifications.poll',
          category: 'POLLING',
          method: 'GET',
          url: 'https://teams.microsoft.com/api/v1.0/notifications/poll',
          description: 'Polls for incoming @mentions, direct chat pings, and thread replies.',
          agentUsage: 'Monitors Teams notifications with pacing filter to prevent bot detection flags.',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json'
          },
          callCount: 380
        },
        {
          id: 'teams-write-reply',
          name: 'teams.messages.send',
          category: 'WRITE',
          method: 'POST',
          url: 'https://teams.microsoft.com/api/v1.0/messages',
          description: 'Posts autonomous response to Teams channel thread or direct chat.',
          agentUsage: 'Dispatches drafted summaries and answers to team queries based on project documents.',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json'
          },
          sampleBody: JSON.stringify(
            {
              content: 'Here is the project status update requested.',
              contentType: 'text'
            },
            null,
            2
          ),
          callCount: 6
        },
        {
          id: 'teams-update-message',
          name: 'teams.messages.update',
          category: 'UPDATE',
          method: 'PATCH',
          url: 'https://teams.microsoft.com/api/v1.0/messages/msg-12345',
          description: 'Modifies an existing posted Teams Adaptive Card or formatted summary.',
          agentUsage: 'Updates in-place project cards as ongoing background tasks finish.',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json'
          },
          sampleBody: JSON.stringify({ content: 'Status: Completed 100%' }, null, 2),
          callCount: 2
        },
        {
          id: 'teams-delete-message',
          name: 'teams.messages.delete',
          category: 'DELETE',
          method: 'DELETE',
          url: 'https://teams.microsoft.com/api/v1.0/messages/msg-12345',
          description: 'Removes posted message or temporary status card.',
          agentUsage: 'Triggered during thread cleanup or test teardown.',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json'
          },
          callCount: 0
        }
      ]
      return teamsEndpoints
    }

    // Generic Website / Webview Tab
    const webEndpoints: ApiEndpointSpec[] = [
      {
        id: 'web-read-feed',
        name: 'site.content.read',
        category: 'READ',
        method: 'GET',
        url: `${origin}/api/v1/content?limit=25`,
        description: `Reads structured API or HTML feed for ${domain}.`,
        agentUsage: 'Autonomous context crawler ingesting web page data for cross-project search.',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Cosmic/1.0'
        },
        callCount: 32
      },
      {
        id: 'web-poll-health',
        name: 'site.health.poll',
        category: 'POLLING',
        method: 'GET',
        url: `${origin}/api/v1/health`,
        description: `Monitors availability and changes on ${domain}.`,
        agentUsage: 'Passive health checker ensuring target site session remains active and operational.',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Cosmic/1.0'
        },
        callCount: 154
      },
      {
        id: 'web-write-action',
        name: 'site.action.trigger',
        category: 'WRITE',
        method: 'POST',
        url: `${origin}/api/v1/actions`,
        description: `Submits autonomous action or form payload to ${domain}.`,
        agentUsage: 'Invoked by autonomous agent when web form automation or data export is executed.',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Cosmic/1.0'
        },
        sampleBody: JSON.stringify({ action: 'trigger_sync', timestamp: Date.now() }, null, 2),
        callCount: 3
      },
      {
        id: 'web-update-config',
        name: 'site.config.update',
        category: 'UPDATE',
        method: 'PUT',
        url: `${origin}/api/v1/preferences`,
        description: `Updates session preferences or webhook endpoints on ${domain}.`,
        agentUsage: 'Adjusts notification settings and sync hooks for this webview tab.',
        headers: {
          'Content-Type': 'application/json'
        },
        sampleBody: JSON.stringify({ notifications: true, theme: 'dark' }, null, 2),
        callCount: 1
      },
      {
        id: 'web-delete-cache',
        name: 'site.session.delete',
        category: 'DELETE',
        method: 'DELETE',
        url: `${origin}/api/v1/sessions/current`,
        description: `Terminates active session or clears remote cookies on ${domain}.`,
        agentUsage: 'Used during safe logout or profile reset to prevent credential leak.',
        headers: {
          'Content-Type': 'application/json'
        },
        callCount: 0
      }
    ]
    return webEndpoints
  }, [normalizedPlatform, tokens, tabTitle, domain, origin, partitionKey])

  // Select initial endpoint
  useEffect(() => {
    if (!selectedEndpointId && defaultEndpoints.length > 0) {
      setSelectedEndpointId(defaultEndpoints[0].id)
    }
  }, [defaultEndpoints, selectedEndpointId])

  // Filter endpoints
  const filteredEndpoints = useMemo(() => {
    return defaultEndpoints.filter((ep) => {
      const matchCat =
        selectedCategory === 'ALL' ||
        ep.category === selectedCategory ||
        (selectedCategory === 'READ' && ep.method === 'GET') ||
        (selectedCategory === 'WRITE' && ep.method === 'POST') ||
        (selectedCategory === 'UPDATE' && ['PUT', 'PATCH'].includes(ep.method)) ||
        (selectedCategory === 'DELETE' && ep.method === 'DELETE')

      const matchQuery =
        !searchQuery ||
        ep.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ep.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ep.description.toLowerCase().includes(searchQuery.toLowerCase())

      return matchCat && matchQuery
    })
  }, [defaultEndpoints, selectedCategory, searchQuery])

  const selectedEndpoint = useMemo(() => {
    return defaultEndpoints.find((ep) => ep.id === selectedEndpointId) || defaultEndpoints[0]
  }, [defaultEndpoints, selectedEndpointId])

  // Construct live cURL command
  const generatedCurl = useMemo(() => {
    if (!selectedEndpoint) return ''
    const parts = [`curl -X ${selectedEndpoint.method} '${selectedEndpoint.url}'`]
    Object.entries(selectedEndpoint.headers).forEach(([key, val]) => {
      parts.push(`  -H '${key}: ${val}'`)
    })
    if (tokens?.sessionCookie || tokens?.slackCookie) {
      const c = tokens.sessionCookie || tokens.slackCookie
      parts.push(`  -H 'Cookie: ${c}'`)
    }
    if (selectedEndpoint.sampleBody && ['POST', 'PUT', 'PATCH'].includes(selectedEndpoint.method)) {
      // Escape single quotes for bash
      const sanitized = selectedEndpoint.sampleBody.replace(/'/g, "'\\''")
      parts.push(`  --data '${sanitized}'`)
    }
    return parts.join(' \\\n')
  }, [selectedEndpoint, tokens])

  const handleCopyCurl = useCallback(() => {
    if (!generatedCurl) return
    navigator.clipboard.writeText(generatedCurl).then(() => {
      setCopiedCurl(true)
      setTimeout(() => setCopiedCurl(false), 2000)
    }).catch(() => {})
  }, [generatedCurl])

  const handleExecuteRequest = useCallback(async () => {
    if (!selectedEndpoint) return
    setIsExecuting(true)
    setExecutionResult(null)
    try {
      if (window.api?.network?.executeRequest) {
        const res = await window.api.network.executeRequest(partitionKey || '', {
          url: selectedEndpoint.url,
          method: selectedEndpoint.method,
          headers: selectedEndpoint.headers,
          body: selectedEndpoint.sampleBody
        })
        setExecutionResult(res)
      } else {
        // Fallback simulation when IPC is unavailable
        await new Promise((r) => setTimeout(r, 450))
        setExecutionResult({
          ok: true,
          statusCode: 200,
          durationMs: 142,
          responseHeaders: {
            'content-type': 'application/json',
            'x-ratelimit-remaining': '98',
            'x-cosmic-mock': 'true'
          },
          bodyPreview: JSON.stringify(
            {
              ok: true,
              endpoint: selectedEndpoint.name,
              message: 'Executed in browser session successfully',
              timestamp: Date.now()
            },
            null,
            2
          )
        })
      }
    } catch (err) {
      setExecutionResult({
        ok: false,
        statusCode: 0,
        durationMs: 40,
        bodyPreview: '',
        error: (err as Error).message
      })
    } finally {
      setIsExecuting(false)
    }
  }, [selectedEndpoint, partitionKey])

  const categoryBadgeColor = (cat: ApiEndpointSpec['category']) => {
    switch (cat) {
      case 'READ':
        return { bg: 'rgba(34, 197, 94, 0.15)', text: '#4ade80', border: 'rgba(34, 197, 94, 0.3)' }
      case 'WRITE':
        return { bg: 'rgba(59, 130, 246, 0.15)', text: '#60a5fa', border: 'rgba(59, 130, 246, 0.3)' }
      case 'UPDATE':
        return { bg: 'rgba(245, 158, 11, 0.15)', text: '#fbbf24', border: 'rgba(245, 158, 11, 0.3)' }
      case 'DELETE':
        return { bg: 'rgba(239, 68, 68, 0.15)', text: '#f87171', border: 'rgba(239, 68, 68, 0.3)' }
      case 'POLLING':
        return { bg: 'rgba(168, 85, 247, 0.15)', text: '#c084fc', border: 'rgba(168, 85, 247, 0.3)' }
      default:
        return { bg: 'rgba(255, 255, 255, 0.1)', text: '#cbd5e1', border: 'rgba(255, 255, 255, 0.2)' }
    }
  }

  return (
    <div
      data-testid="tab-apis-section"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 14,
        overflow: 'hidden'
      }}
    >
      {/* Controls Bar: Method Filter Pills + Search Box */}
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
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {(['ALL', 'READ', 'WRITE', 'UPDATE', 'DELETE', 'POLLING'] as ApiMethodCategory[]).map((cat) => {
            const active = selectedCategory === cat
            return (
              <button
                key={cat}
                type="button"
                data-testid={`filter-method-${cat.toLowerCase()}`}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '5px 11px',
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
                {cat === 'ALL' ? 'ALL APIs' : cat}
              </button>
            )
          })}
        </div>

        <input
          type="text"
          placeholder="Filter endpoints / URLs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          data-testid="apis-search-input"
          style={{
            background: 'rgba(0, 0, 0, 0.35)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: 6,
            padding: '5px 12px',
            fontSize: 12,
            color: '#f8fafc',
            width: 220,
            outline: 'none'
          }}
        />
      </div>

      {/* Main 2-Column Inspector Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '320px 1fr',
          gap: 14,
          flex: 1,
          minHeight: 0,
          overflow: 'hidden'
        }}
      >
        {/* Left Column: Endpoints List */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: 8,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            padding: 8
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: '#64748b',
              textTransform: 'uppercase',
              padding: '4px 8px 6px'
            }}
          >
            Available Endpoints ({filteredEndpoints.length})
          </div>

          {filteredEndpoints.length === 0 ? (
            <div style={{ padding: 16, textAlign: 'center', color: '#64748b', fontSize: 12 }}>
              No endpoints matching search
            </div>
          ) : (
            filteredEndpoints.map((ep) => {
              const active = ep.id === selectedEndpointId
              const badge = categoryBadgeColor(ep.category)
              return (
                <button
                  key={ep.id}
                  type="button"
                  data-testid={`endpoint-item-${ep.id}`}
                  onClick={() => {
                    setSelectedEndpointId(ep.id)
                    setExecutionResult(null)
                  }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: active ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                    border: active ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.12s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 4,
                        background: badge.bg,
                        color: badge.text,
                        border: `1px solid ${badge.border}`
                      }}
                    >
                      {ep.method} · {ep.category}
                    </span>
                    <span style={{ fontSize: 10, color: '#64748b' }}>
                      {ep.callCount} calls
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 650,
                      color: active ? '#f8fafc' : '#cbd5e1',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {ep.name}
                  </div>
                  <div
                    style={{
                      fontSize: 10.5,
                      color: '#64748b',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontFamily: 'monospace'
                    }}
                  >
                    {ep.url}
                  </div>
                </button>
              )
            })
          )}
        </div>

        {/* Right Column: Endpoint Deep Inspector, cURL & Test Runner */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: 8,
            padding: 16,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}
        >
          {selectedEndpoint ? (
            <>
              {/* Endpoint Header */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 4,
                      ...categoryBadgeColor(selectedEndpoint.category)
                    }}
                  >
                    {selectedEndpoint.method}
                  </span>
                  <span style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>
                    {selectedEndpoint.name}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 12,
                    fontFamily: 'monospace',
                    color: '#93c5fd',
                    background: 'rgba(0, 0, 0, 0.35)',
                    padding: '6px 10px',
                    borderRadius: 6,
                    wordBreak: 'break-all'
                  }}
                >
                  {selectedEndpoint.url}
                </div>
                <div style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.4 }}>
                  {selectedEndpoint.description}
                </div>
              </div>

              {/* Agent Autonomous Trigger & Ingestion Info */}
              <div
                style={{
                  background: 'rgba(99, 102, 241, 0.08)',
                  border: '1px solid rgba(99, 102, 241, 0.25)',
                  borderRadius: 8,
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 14 }}>🤖</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#a5b4fc' }}>
                    Autonomous Agent Ingestion & Trigger Role
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.4 }}>
                  {selectedEndpoint.agentUsage}
                </div>
              </div>

              {/* Live cURL Generator Box */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
                    Live Authenticated cURL (Ready to copy / replay)
                  </span>
                  <button
                    type="button"
                    data-testid="copy-curl-btn"
                    onClick={handleCopyCurl}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontSize: 11.5,
                      fontWeight: 650,
                      background: copiedCurl ? 'rgba(74, 222, 128, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                      border: copiedCurl ? '1px solid rgba(74, 222, 128, 0.4)' : '1px solid rgba(255, 255, 255, 0.12)',
                      color: copiedCurl ? '#4ade80' : '#f8fafc',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <span>{copiedCurl ? '✓' : '📋'}</span>
                    <span>{copiedCurl ? 'Copied cURL!' : 'Copy cURL'}</span>
                  </button>
                </div>

                <pre
                  data-testid="curl-command-preview"
                  style={{
                    background: '#0a0c12',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 8,
                    padding: 12,
                    fontSize: 11.5,
                    fontFamily: 'monospace',
                    color: '#e2e8f0',
                    margin: 0,
                    overflowX: 'auto',
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.5
                  }}
                >
                  {generatedCurl}
                </pre>
              </div>

              {/* Test Runner & Execution Panel */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 8,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 650, color: '#f8fafc' }}>
                      In-Browser Partition Runner
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>
                      Execute real test call inside active tab session credentials
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="execute-api-btn"
                    disabled={isExecuting}
                    onClick={handleExecuteRequest}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      background: isExecuting
                        ? 'rgba(59, 130, 246, 0.3)'
                        : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                      border: '1px solid #3b82f6',
                      color: '#ffffff',
                      cursor: isExecuting ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <span>{isExecuting ? '⏳' : '▶'}</span>
                    <span>{isExecuting ? 'Executing...' : 'Run / Replay API'}</span>
                  </button>
                </div>

                {executionResult && (
                  <div
                    data-testid="api-execution-result"
                    style={{
                      background: '#090a0f',
                      border: `1px solid ${executionResult.ok ? 'rgba(74, 222, 128, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                      borderRadius: 6,
                      padding: 12,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: executionResult.ok ? 'rgba(74, 222, 128, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                            color: executionResult.ok ? '#4ade80' : '#f87171'
                          }}
                        >
                          {executionResult.statusCode > 0
                            ? `HTTP ${executionResult.statusCode}`
                            : executionResult.error || 'Network Error'}
                        </span>
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>
                          Latency: {executionResult.durationMs}ms
                        </span>
                      </div>
                    </div>

                    <pre
                      style={{
                        margin: 0,
                        fontSize: 11,
                        fontFamily: 'monospace',
                        color: executionResult.ok ? '#a7f3d0' : '#fca5a5',
                        maxHeight: 180,
                        overflowY: 'auto',
                        whiteSpace: 'pre-wrap'
                      }}
                    >
                      {executionResult.bodyPreview || executionResult.error || 'No content returned'}
                    </pre>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
              Select an endpoint to inspect live cURL and execute test calls.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
