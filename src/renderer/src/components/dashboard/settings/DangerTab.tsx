import React from 'react'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'

export interface DangerTabProps {
  project: DashboardProject
  confirmDelete: boolean
  setConfirmDelete: (confirm: boolean) => void
  handleDeleteProject: () => Promise<void>
}

export function DangerTab({
  project,
  confirmDelete,
  setConfirmDelete,
  handleDeleteProject
}: DangerTabProps): React.JSX.Element {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="ws-settings-section is-danger">
        <header className="ws-settings-head">
          <h4 style={{ color: 'var(--danger)' }}>Danger zone</h4>
          <p>Irreversible actions for this project card.</p>
        </header>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <p style={{ fontSize: '13px', color: 'var(--text)', margin: 0 }}>
            Deleting this card will stop all automated syncing, clear its insight cache, and remove it from the dashboard.
          </p>
          {confirmDelete ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                style={{
                  background: 'var(--danger)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 16px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                onClick={() => void handleDeleteProject()}
                data-testid="confirm-delete-project"
              >
                Yes, permanently delete {project.name}
              </button>
              <button
                type="button"
                className="dash-subtle"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <div>
              <button
                type="button"
                style={{
                  background: 'transparent',
                  color: 'var(--danger)',
                  border: '1px solid var(--danger)',
                  borderRadius: '8px',
                  padding: '8px 14px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
                onClick={() => setConfirmDelete(true)}
                data-testid="delete-project-btn"
              >
                Delete this project
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
