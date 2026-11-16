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
  setToast
}: {
  project: DashboardProject | null
  source: ProjectSource | null
  setSource: (src: ProjectSource | null) => void
  setToast: (msg: string | null) => void
}): React.JSX.Element | null {
  if (!project || !source) return null
  return (
    <PlatformControlModal
      open
      project={project}
      source={source}
      onClose={() => {
        setSource(null)
        void window.api?.profiles?.setEmbedVisible?.(true)
      }}
      onSaved={() => {
        void useDashboardStore.getState().loadSnapshot()
        setToast('Platform settings saved.')
      }}
    />
  )
}
