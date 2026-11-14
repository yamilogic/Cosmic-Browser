import { randomUUID } from 'crypto'
import type { Session } from 'electron'
import type {
  InterceptedHttpRequest,
  ExtractedAuthTokens,
  NetworkTrafficFilter
} from '../../shared/network-contract'

export interface PassiveNetworkMonitorOptions {
  maxEntriesPerPartition?: number
}

interface RawRequestInput {
  partitionKey: string
  method: string
  url: string
  requestHeaders: Record<string, string>
  responseHeaders?: Record<string, string | string[]>
  statusCode?: number
  durationMs?: number
  timestamp?: number
}

export class PassiveNetworkMonitor {
  private readonly maxEntries: number
  private readonly partitions = new Map<string, InterceptedHttpRequest[]>()
  private readonly tokens = new Map<string, ExtractedAuthTokens>()
  private readonly urlTimestamps = new Map<string, number[]>() // partition:method:pathname -> timestamps
  private readonly attachedSessions = new Set<string>()

  constructor(options: PassiveNetworkMonitorOptions = {}) {
    this.maxEntries = options.maxEntriesPerPartition ?? 500
  }

  recordRawRequest(input: RawRequestInput): InterceptedHttpRequest {
    const timestamp = input.timestamp || Date.now()
    let hostname = ''
    let pathname = ''

    try {
      const parsed = new URL(input.url)
      hostname = parsed.hostname
      pathname = parsed.pathname
    } catch {
      hostname = 'unknown'
      pathname = input.url
    }

    // 1. Polling detection
    const trackingKey = `${input.partitionKey}:${input.method.toUpperCase()}:${pathname}`
    let isPolling = false
    let pollIntervalSeconds: number | undefined

    const history = this.urlTimestamps.get(trackingKey) || []
    history.push(timestamp)
    // keep last 5 timestamps
    if (history.length > 5) history.shift()
    this.urlTimestamps.set(trackingKey, history)

    if (history.length >= 3) {
      const intervals: number[] = []
      for (let i = 1; i < history.length; i++) {
        intervals.push((history[i] - history[i - 1]) / 1000)
      }
      const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length
      const consistent = intervals.every((intv) => Math.abs(intv - avg) <= Math.max(3, avg * 0.25))
      if (avg >= 1 && avg <= 120 && consistent) {
        isPolling = true
        pollIntervalSeconds = Math.round(avg)
      }
    }

    // 2. Auth token extraction
    this.extractTokensFromHeaders(input.partitionKey, input.requestHeaders)

    const request: InterceptedHttpRequest = {
      id: `req_${Date.now().toString(36)}_${randomUUID().slice(0, 6)}`,
      partitionKey: input.partitionKey,
      method: input.method.toUpperCase(),
      url: input.url,
      hostname,
      pathname,
      statusCode: input.statusCode,
      requestHeaders: input.requestHeaders,
      responseHeaders: input.responseHeaders,
      durationMs: input.durationMs,
      timestamp,
      isPolling,
      pollIntervalSeconds
    }

    // 3. Ring buffer storage
    const list = this.partitions.get(input.partitionKey) || []
    list.push(request)
    if (list.length > this.maxEntries) {
      list.shift()
    }
    this.partitions.set(input.partitionKey, list)

    return request
  }

  private extractTokensFromHeaders(partitionKey: string, headers: Record<string, string>): void {
    const existing = this.tokens.get(partitionKey) || {
      partitionKey,
      detectedAt: Date.now()
    }

    for (const [key, value] of Object.entries(headers)) {
      const lowerKey = key.toLowerCase()

      // Authorization header
      if (lowerKey === 'authorization' && typeof value === 'string') {
        const val = value.trim()
        if (val.startsWith('Bearer ')) {
          const token = val.slice(7).trim()
          existing.bearerToken = token
          if (token.startsWith('xoxc-')) {
            existing.slackClientToken = token
          }
        }
      }

      // Cookies
      if (lowerKey === 'cookie' && typeof value === 'string') {
        const parts = value.split(';')
        for (const part of parts) {
          const [cName, cVal] = part.trim().split('=')
          if (cName === 'd' && cVal && cVal.startsWith('xoxd-')) {
            existing.slackCookie = cVal
          }
          if (cName.toLowerCase().includes('session') && cVal) {
            existing.sessionCookie = cVal
          }
        }
      }

      // Custom API Keys
      if ((lowerKey === 'x-api-key' || lowerKey === 'api-key') && typeof value === 'string') {
        existing.apiKey = value
      }
    }

    existing.detectedAt = Date.now()
    this.tokens.set(partitionKey, existing)
  }

  getRequests(partitionKey: string, filter?: NetworkTrafficFilter): InterceptedHttpRequest[] {
    const list = this.partitions.get(partitionKey) || []
    let result = list

    if (filter?.method) {
      result = result.filter((r) => r.method === filter.method?.toUpperCase())
    }
    if (filter?.onlyPolling) {
      result = result.filter((r) => r.isPolling)
    }
    if (filter?.searchQuery) {
      const query = filter.searchQuery.toLowerCase()
      result = result.filter((r) => r.url.toLowerCase().includes(query))
    }
    if (filter?.limit && filter.limit > 0) {
      result = result.slice(-filter.limit)
    }

    return result
  }

  getExtractedTokens(partitionKey: string): ExtractedAuthTokens {
    return (
      this.tokens.get(partitionKey) || {
        partitionKey,
        detectedAt: Date.now()
      }
    )
  }

  clear(partitionKey: string): void {
    this.partitions.delete(partitionKey)
    this.urlTimestamps.clear()
  }

  /**
   * Passive Chromium C++ hook into Electron session.webRequest.
   * Completely invisible to the web page: 0 DOM modifications, 0 bot risk.
   */
  attachToSession(targetSession: Session, partitionKey: string): void {
    if (this.attachedSessions.has(partitionKey)) return
    this.attachedSessions.add(partitionKey)

    const pendingRequests = new Map<string, { start: number; headers: Record<string, string> }>()

    targetSession.webRequest.onBeforeSendHeaders(
      { urls: ['http://*/*', 'https://*/*'] },
      (details, callback) => {
        pendingRequests.set(String(details.id), {
          start: Date.now(),
          headers: details.requestHeaders as Record<string, string>
        })
        callback({ requestHeaders: details.requestHeaders })
      }
    )

    targetSession.webRequest.onCompleted(
      { urls: ['http://*/*', 'https://*/*'] },
      (details) => {
        const pending = pendingRequests.get(String(details.id))
        const durationMs = pending ? Date.now() - pending.start : undefined
        pendingRequests.delete(String(details.id))

        this.recordRawRequest({
          partitionKey,
          method: details.method,
          url: details.url,
          statusCode: details.statusCode,
          requestHeaders: pending?.headers || {},
          responseHeaders: details.responseHeaders as Record<string, string | string[]>,
          durationMs
        })
      }
    )
  }
}
