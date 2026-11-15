import React from 'react'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import AiSettingsForm from '../AiSettingsForm'

export interface AiTabProps {
  project: DashboardProject
}

export function AiTab({ project }: AiTabProps): React.JSX.Element {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section
        className="ws-settings-section"
        id="project-ai-settings"
        tabIndex={-1}
        aria-label="AI settings"
      >
        <header className="ws-settings-head">
          <h4>AI configuration</h4>
          <p>
            Used by this card&apos;s insight refresh and project chat. Leave{' '}
            <b>Use global settings</b> on to inherit the dashboard workspace key and model.
          </p>
        </header>
        <AiSettingsForm projectId={project.id} />
      </section>
    </div>
  )
}
