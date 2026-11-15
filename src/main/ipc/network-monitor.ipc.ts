import { session } from 'electron'
import { handleInvoke } from './handle'
import { IpcChannels } from '../../shared/ipc-contract'
import type { PassiveNetworkMonitor } from '../network/passive-network-monitor'
import type {
  InterceptedHttpRequest,
  ExtractedAuthTokens,
  NetworkTrafficFilter
} from '../../shared/network-contract'
import type {
  TabCookieRecord,
  LiveApiExecuteRequest,
  LiveApiExecuteResult
} from '../../shared/tab-observability-types'

export interface NetworkMonitorIpcDeps {
  networkMonitor: PassiveNetworkMonitor
}

export function registerNetworkMonitorIpc(deps: NetworkMonitorIpcDeps): void {
  const { networkMonitor } = deps

  handleInvoke<
    { partitionKey: string; filter?: NetworkTrafficFilter },
    InterceptedHttpRequest[]
  >(IpcChannels.NetworkGetRequests, async ({ partitionKey, filter }) => {
    return networkMonitor.getRequests(partitionKey, filter)
  })

  handleInvoke<{ partitionKey: string }, ExtractedAuthTokens>(
    IpcChannels.NetworkGetTokens,
    async ({ partitionKey }) => {
      return networkMonitor.getExtractedTokens(partitionKey)
    }
  )

  handleInvoke<{ partitionKey: string }, void>(
    IpcChannels.NetworkClear,
    async ({ partitionKey }) => {
      networkMonitor.clear(partitionKey)
    }
  )

  handleInvoke<{ partitionKey: string }, TabCookieRecord[]>(
    IpcChannels.NetworkGetCookies,
    async ({ partitionKey }) => {
      try {
        if (!session || typeof session.fromPartition !== 'function') {
          return []
        }
        const targetSession = partitionKey ? session.fromPartition(partitionKey) : session.defaultSession
        if (!targetSession?.cookies?.get) {
          return []
        }
        const rawCookies = await targetSession.cookies.get({})
        return rawCookies.map((c) => ({
          name: c.name,
          value: c.value,
          domain: c.domain || '',
          path: c.path || '/',
          secure: Boolean(c.secure),
          httpOnly: Boolean(c.httpOnly),
          session: Boolean(c.session),
          expirationDate: c.expirationDate,
          accessCount: 1,
          lastAccessed: Date.now()
        }))
      } catch {
        return []
      }
    }
  )

  handleInvoke<
    { partitionKey: string; request: LiveApiExecuteRequest },
    LiveApiExecuteResult
  >(IpcChannels.NetworkExecuteRequest, async ({ partitionKey, request }) => {
    const startTime = Date.now()
    try {
      const targetSession =
        session && typeof session.fromPartition === 'function' && partitionKey
          ? session.fromPartition(partitionKey)
          : session?.defaultSession

      const fetchFn =
        targetSession && typeof (targetSession as any).fetch === 'function'
          ? (targetSession as any).fetch.bind(targetSession)
          : fetch

      const method = (request.method || 'GET').toUpperCase()
      const hasBody = ['POST', 'PUT', 'PATCH'].includes(method) && Boolean(request.body)

      const response = await fetchFn(request.url, {
        method,
        headers: request.headers,
        body: hasBody ? request.body : undefined
      })

      const durationMs = Date.now() - startTime
      const text = await response.text()
      const responseHeaders: Record<string, string> = {}
      if (response.headers && typeof response.headers.forEach === 'function') {
        response.headers.forEach((val: string, key: string) => {
          responseHeaders[key] = val
        })
      }

      return {
        ok: response.ok,
        statusCode: response.status,
        durationMs,
        responseHeaders,
        bodyPreview: text.length > 5000 ? text.slice(0, 5000) + '... (truncated)' : text
      }
    } catch (err) {
      return {
        ok: false,
        statusCode: 0,
        durationMs: Date.now() - startTime,
        bodyPreview: '',
        error: (err as Error).message
      }
    }
  })
}
