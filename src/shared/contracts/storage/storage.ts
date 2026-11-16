// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
export interface PartitionStorageInfo {
  id: string
  partitionName: string
  label: string
  type: 'global' | 'profile' | 'card' | 'custom_link' | 'orphaned'
  ownerName?: string
  totalSizeBytes: number
  cacheSizeBytes: number
  hasSession: boolean
}

export interface StorageSummaryResult {
  totalDiskUsageBytes: number
  totalCacheUsageBytes: number
  orphanedCount: number
  partitions: PartitionStorageInfo[]
}

export interface CleanStoragePayload {
  mode: 'safe_cache_only' | 'full_reset'
  partitionIds?: string[]
  removeOrphaned?: boolean
}

export interface CleanStorageResult {
  ok: boolean
  freedBytes: number
  cleanedCount: number
  error?: string
}
