import React from 'react'
import type { DashboardProject, PersonRole } from '../../../../../shared/dashboard-contract'

export interface GeneralTabProps {
  project: DashboardProject
  activityState: any
  manualPersonName: string
  setManualPersonName: (n: string) => void
  manualPersonRole: PersonRole
  setManualPersonRole: (r: PersonRole) => void
  handleToggleAdvanceControl: () => Promise<void>
  handleUpdatePersonRole: (personName: string, role: PersonRole) => Promise<void>
  handleRemovePersonRole: (personName: string) => Promise<void>
}

export function GeneralTab({
  project,
  activityState,
  manualPersonName,
  setManualPersonName,
  manualPersonRole,
  setManualPersonRole,
  handleToggleAdvanceControl,
  handleUpdatePersonRole,
  handleRemovePersonRole
}: GeneralTabProps): React.JSX.Element {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="ws-settings-section">
        <header className="ws-settings-head">
          <h4>General information</h4>
          <p>Basic workspace metadata and card identity.</p>
        </header>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Project name
            </label>
            <input
              type="text"
              readOnly
              value={project.name}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 'var(--radius-input)',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
                fontSize: '14px'
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Client workspace
            </label>
            <input
              type="text"
              readOnly
              value={project.clientName || project.teamName || '—'}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 'var(--radius-input)',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
                fontSize: '14px'
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Project ID
            </label>
            <code
              style={{
                display: 'inline-block',
                padding: '6px 10px',
                borderRadius: 'var(--radius-chip)',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                color: 'var(--text-muted)',
                fontSize: '12px'
              }}
            >
              {project.id}
            </code>
          </div>
        </div>
      </section>

      {/* Advance Dashboard Control Section */}
      <section className="ws-settings-section">
        <header className="ws-settings-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h4>Advance dashboard control</h4>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
              Enable participant role tagging (Client, Me, Team, Bot). When OFF (default), Orbit automatically scrapes and builds the dashboard without manual tagging.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleToggleAdvanceControl()}
            style={{
              background: project.advanceDashboardControl ? '#10b981' : 'var(--surface)',
              color: project.advanceDashboardControl ? '#fff' : 'var(--text-muted)',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '6px 14px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>{project.advanceDashboardControl ? '● ON' : '○ OFF'}</span>
          </button>
        </header>

        {project.advanceDashboardControl ? (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', background: 'var(--surface)', padding: '10px 14px', borderRadius: 'var(--radius-chip)', border: '1px solid var(--border)' }}>
              Tag each participant with their role. The AI uses these roles to distinguish the client asks, response times, and team deliverables. Bots are excluded from sentiment.
            </div>

            {Array.from(new Set([
              ...(activityState.activity?.participants ?? []).map((p: any) => p.name),
              ...Object.keys(project.personRoles || {})
            ])).filter(Boolean).length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '8px 0' }}>
                No participants detected yet. Scrape a channel to discover participants, or add them manually below.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {Array.from(new Set([
                  ...(activityState.activity?.participants ?? []).map((p: any) => p.name),
                  ...Object.keys(project.personRoles || {})
                ])).filter(Boolean).map((name) => {
                  const currentRole: PersonRole = (project.personRoles || {})[name.toLowerCase()] || (
                    project.selfUserId && name.toLowerCase() === project.selfUserId.toLowerCase()
                      ? 'me'
                      : 'client'
                  )
                  const pInfo = (activityState.activity?.participants ?? []).find(
                    (p: any) => p.name.toLowerCase() === name.toLowerCase()
                  )

                  return (
                    <div
                      key={name}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        background: 'var(--surface)',
                        borderRadius: 'var(--radius-chip)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '13px' }}>{name}</strong>
                        {pInfo ? (
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: '8px' }}>
                            ({pInfo.count} msgs)
                          </span>
                        ) : null}
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        {(['client', 'me', 'team', 'bot'] as const).map((r) => {
                          const isActive = currentRole === r
                          return (
                            <button
                              key={r}
                              type="button"
                              onClick={() => void handleUpdatePersonRole(name, r)}
                              style={{
                                background: isActive
                                  ? r === 'client'
                                    ? '#10b981'
                                    : r === 'me'
                                      ? '#3b82f6'
                                      : r === 'team'
                                        ? '#8b5cf6'
                                        : '#64748b'
                                  : 'transparent',
                                color: isActive ? '#fff' : 'var(--text-muted)',
                                border: `1px solid ${isActive ? 'transparent' : 'var(--border)'}`,
                                borderRadius: '12px',
                                padding: '3px 10px',
                                fontSize: '11px',
                                cursor: 'pointer',
                                fontWeight: isActive ? 600 : 400
                              }}
                            >
                              {r === 'client'
                                ? 'Client'
                                : r === 'me'
                                  ? 'Me'
                                  : r === 'team'
                                    ? 'Team'
                                    : 'Bot'}
                            </button>
                          )
                        })}
                        {(project.personRoles || {})[name.toLowerCase()] ? (
                          <button
                            type="button"
                            onClick={() => void handleRemovePersonRole(name)}
                            title="Reset to auto"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                              fontSize: '13px',
                              marginLeft: '4px'
                            }}
                          >
                            ×
                          </button>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Add manual person */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px' }}>
              <input
                type="text"
                placeholder="Add person name…"
                value={manualPersonName}
                onChange={(e) => setManualPersonName(e.target.value)}
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-input)',
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                  fontSize: '13px'
                }}
              />
              <select
                value={manualPersonRole}
                onChange={(e) => setManualPersonRole(e.target.value as PersonRole)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-input)',
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                  fontSize: '13px'
                }}
              >
                <option value="client">Client</option>
                <option value="me">Me</option>
                <option value="team">Team / Freelancer</option>
                <option value="bot">Bot</option>
              </select>
              <button
                type="button"
                disabled={!manualPersonName.trim()}
                onClick={() => {
                  if (manualPersonName.trim()) {
                    void handleUpdatePersonRole(manualPersonName.trim(), manualPersonRole)
                    setManualPersonName('')
                  }
                }}
                style={{
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-input)',
                  background: '#3b82f6',
                  color: '#fff',
                  border: 'none',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Add Tag
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  )
}
