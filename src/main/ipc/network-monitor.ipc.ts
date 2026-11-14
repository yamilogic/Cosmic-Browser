import { handleInvoke } from './handle'
import { IpcChannels } from '../../shared/ipc-contract'
import type { PassiveNetworkMonitor } from '../network/passive-network-monitor'
import type {
  InterceptedHttpRequest,
  ExtractedAuthTokens,
  NetworkTrafficFilter
} from '../../shared/network-contract'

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
}
