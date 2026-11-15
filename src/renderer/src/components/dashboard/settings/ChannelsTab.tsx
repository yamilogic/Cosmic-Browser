import React from 'react'
import type { DashboardChatTokenStatus, DashboardProject } from '../../../../../shared/dashboard-contract'
import DashboardWizard from '../DashboardWizard'

export interface ChannelsTabProps {
  project: DashboardProject
  editWorkspace: boolean
  setEditWorkspace: (edit: boolean) => void
  tokenStatus: DashboardChatTokenStatus | null
}

export function ChannelsTab({
  project,
  editWorkspace,
  setEditWorkspace,
  tokenStatus
}: ChannelsTabProps): React.JSX.Element {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="ws-settings-section">
        <header className="ws-settings-head">
          <h4>Workspace &amp; channels</h4>
          <p>
            Connector: <b>{project.tokenSource === 'oauth' ? 'OAuth app' : 'manual token'}</b> ·{' '}
            {project.teamName ?? project.teamId} ·{' '}
            {project.monitors.map((m) => `#${m.channelName}`).join(', ') || 'no channels'}
          </p>
        </header>
        {editWorkspace ? (
          <DashboardWizard inline projectId={project.id} onDone={() => setEditWorkspace(false)} />
        ) : (
          <button type="button" className="dash-subtle" onClick={() => setEditWorkspace(true)}>
            Edit workspace &amp; channels
          </button>
        )}
      </section>

      <section className="ws-settings-section">
        <header className="ws-settings-head">
          <h4>Slack token &amp; permissions</h4>
          <p>
            Read-only here. Slack Chat reads history with this token; sending replies additionally
            needs the <b>chat:write</b> scope.
          </p>
        </header>
        {tokenStatus === null ? (
          <p className="ws-settings-token-state">Checking token…</p>
        ) : (
          <div className="ws-settings-token">
            <p className="ws-settings-token-state">
              {tokenStatus.connected ? (
                <span className="ws-settings-token-dot ok" aria-hidden="true" />
              ) : (
                <span className="ws-settings-token-dot off" aria-hidden="true" />
              )}
              <b>
                {tokenStatus.connected
                  ? tokenStatus.source === 'oauth'
                    ? 'Connected via OAuth app'
                    : 'Connected via manual token'
                  : 'Not connected'}
              </b>
              {tokenStatus.teamName ? ` · ${tokenStatus.teamName}` : ''}
            </p>
            {tokenStatus.maskedToken ? (
              <p className="ws-settings-token-line">
                Token:{' '}
                <span className="proj-token-chip selectable">
                  {tokenStatus.maskedToken.replace(/[`'"]/g, '')}
                </span>{' '}
                (full token stays encrypted in this app)
              </p>
            ) : null}
            {tokenStatus.scopes ? (
              <p className="ws-settings-token-line">
                Scopes: <code className="selectable">{tokenStatus.scopes.join(', ')}</code>
              </p>
            ) : tokenStatus.connected ? (
              <p className="ws-settings-token-line">
                Slack doesn&apos;t report scopes for this token type — sending is decided by the
                token; errors surface when you send.
              </p>
            ) : null}
            {tokenStatus.canSend === true ? (
              <p className="ai-settings-notice">Sending is enabled — chat:write is granted.</p>
            ) : null}
            {tokenStatus.canSend === false ? (
              <p className="ai-settings-error">
                Read-only: this token is missing the <b>chat:write</b> scope, so Cosmic cannot post
                replies. Add <b>chat:write</b> to the Slack app&apos;s User Token Scopes (OAuth
                &amp; Permissions), reinstall or reconnect the workspace, then try again.
              </p>
            ) : null}
          </div>
        )}
      </section>
    </div>
  )
}
