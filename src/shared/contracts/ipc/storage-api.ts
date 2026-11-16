// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { CleanStoragePayload, CleanStorageResult, StorageSummaryResult } from '../storage'

export interface StorageApi {
  getSummary: () => Promise<StorageSummaryResult>
  clean: (payload: CleanStoragePayload) => Promise<CleanStorageResult>
}
