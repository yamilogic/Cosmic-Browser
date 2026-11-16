// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import { GLOBAL_PROFILE_ID } from './model'
import type { Profile } from './model'

/** Strictly check if a profile is a Global Company Account */
export function isGlobalAccountProfile(profile: Profile): boolean {
  if (profile.id === GLOBAL_PROFILE_ID || profile.isGlobalProfile === true) return true
  const scope = profile.accountScope
  if (scope === 'global' || scope === 'both') return true
  // Any profile visible in the main sidebar (hiddenInSidebar !== true) and not explicitly marked individual is Global
  if (profile.hiddenInSidebar !== true && scope !== 'individual') return true
  return false
}

/** Strictly check if a profile is an Individual Profile */
export function isIndividualProfile(profile: Profile): boolean {
  const scope = profile.accountScope
  if (scope === 'both') return true
  if (scope === 'individual') return true
  if (profile.hiddenInSidebar === true && scope !== 'global' && scope !== 'observer') return true
  return false
}
