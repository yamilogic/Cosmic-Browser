/**
 * Network Contract — Types for passive, undetectable HTTP traffic monitoring & auth extraction.
 */

export interface InterceptedHttpRequest {
  id: string
  partitionKey: string
  method: string
  url: string
  hostname: string
  pathname: string
  statusCode?: number
  requestHeaders: Record<string, string>
  responseHeaders?: Record<string, string | string[]>
  durationMs?: number
  timestamp: number
  isPolling: boolean
  pollIntervalSeconds?: number
}

export interface ExtractedAuthTokens {
  partitionKey: string
  bearerToken?: string
  slackClientToken?: string
  slackCookie?: string
  sessionCookie?: string
  apiKey?: string
  detectedAt: number
}

export interface NetworkTrafficFilter {
  partitionKey?: string
  method?: string
  searchQuery?: string
  onlyPolling?: boolean
  limit?: number
}
