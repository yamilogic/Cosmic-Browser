// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
export interface NetworkApi {
  getRequests: (
    partitionKey: string,
    filter?: import('../../network-contract').NetworkTrafficFilter
  ) => Promise<import('../../network-contract').InterceptedHttpRequest[]>
  getTokens: (
    partitionKey: string
  ) => Promise<import('../../network-contract').ExtractedAuthTokens>
  clear: (partitionKey: string) => Promise<void>
  onOpenDrawer: (
    callback: (payload: { partitionKey: string; tab: 'apis' | 'logs' | 'auth' }) => void
  ) => () => void
  getCookies: (
    partitionKey: string
  ) => Promise<import('../../tab-observability-types').TabCookieRecord[]>
  executeRequest: (
    partitionKey: string,
    request: import('../../tab-observability-types').LiveApiExecuteRequest
  ) => Promise<import('../../tab-observability-types').LiveApiExecuteResult>
}
