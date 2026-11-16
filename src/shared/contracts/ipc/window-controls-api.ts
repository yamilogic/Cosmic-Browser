// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
export interface WindowControlsApi {
  minimize: () => Promise<void>
  maximize: () => Promise<void>
  close: () => Promise<void>
  isMaximized: () => Promise<boolean>
}
