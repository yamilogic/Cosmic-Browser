import React from 'react'
import type { DashboardProject, ProjectSource } from '../../../shared/dashboard-contract'
import { PlatformControlModal } from '../platforms/components/PlatformControlModal'
import { useDashboardStore } from '../hooks/useDashboard'

/**
 * Mounts the Slack / Teams / WhatsApp control modal (channel matrix, engine mode, schedule, logs).
 * `project` is the card the rail describes, so the modal opens even when the company filter hides
 * the "active" card. Closing shows the native embed again.
 */
export function ControlModalHost({
  project,
  source,
  setSource,
  setToast,
  restoreEmbedOnClose = true
}: {
  project: DashboardProject | null
  source: ProjectSource | null
  setSource: (src: ProjectSource | null) => void
  setToast: (msg: string | null) => void
  /** App-level host shows the embed again itself; WorkspaceContent's effect owns that for its own modal. */
  restoreEmbedOnClose?: boolean
}): React.JSX.Element | null {
  if (!project || !source) return null
  return (
    <PlatformControlModal
      open
      project={project}
      source={source}
      onClose={() => {
        setSource(null)
        if (restoreEmbedOnClose) void window.api?.profiles?.setEmbedVisible?.(true)
        // the embed re-measures its container on this event, so it never comes back at stale/zero bounds
        window.dispatchEvent(new CustomEvent('layout-bounds-change'))
      }}
      onSaved={() => {
        void useDashboardStore.getState().loadSnapshot()
        setToast('Platform settings saved.')
      }}
    />
  )
}
