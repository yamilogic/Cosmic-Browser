// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
export type AdminStatus = {
  authenticated: boolean
  configured: boolean
  envPathHint: string
}

export type AdminLoginResult = { ok: true } | { ok: false; message: string }
