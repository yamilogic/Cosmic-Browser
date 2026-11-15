import React from 'react'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'

export interface DocumentsTabProps {
  project: DashboardProject
  sourceNotice: string | null
  setSourceNotice: (s: string | null) => void
}

export function DocumentsTab({
  project,
  sourceNotice,
  setSourceNotice
}: DocumentsTabProps): React.JSX.Element {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="ws-settings-section">
        <header className="ws-settings-head">
          <h4>Project Specifications & Documents</h4>
          <p>
            Upload client specifications, SOWs, deliverables docs (.docx, .pdf, .txt, .md).
            The AI integrates these into requirements, milestones, and deliverable tracking.
          </p>
        </header>

        <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              border: '2px dashed var(--border)',
              borderRadius: '8px',
              padding: '24px',
              textAlign: 'center',
              background: 'rgba(255, 255, 255, 0.02)',
              cursor: 'pointer'
            }}
            onClick={() => {
              const input = document.createElement('input')
              input.type = 'file'
              input.accept = '.docx,.pdf,.txt,.md,.json,.csv'
              input.onchange = async (e) => {
                const file = (e.target as HTMLInputElement).files?.[0]
                if (!file) return
                const reader = new FileReader()
                reader.onload = async () => {
                  const base64 = (reader.result as string).split(',')[1]
                  setSourceNotice(`Uploading ${file.name}...`)
                  try {
                    const res = await window.api.dashboard.uploadDocument({
                      projectId: project.id,
                      name: file.name,
                      mimeType: file.type || 'application/octet-stream',
                      dataBase64: base64
                    })
                    if (res.ok) {
                      setSourceNotice(`Uploaded and indexed ${file.name}`)
                      await useDashboardStore.getState().loadSnapshot()
                    } else {
                      setSourceNotice(`Failed: ${res.error}`)
                    }
                  } catch (err) {
                    setSourceNotice(`Error: ${err instanceof Error ? err.message : String(err)}`)
                  }
                  setTimeout(() => setSourceNotice(null), 4000)
                }
                reader.readAsDataURL(file)
              }
              input.click()
            }}
          >
            <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>📤</span>
            <strong style={{ fontSize: '14px', color: 'var(--text)' }}>Click to upload client specification</strong>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
              Supports Word (.docx), PDF (.pdf), Text (.txt), Markdown (.md)
            </p>
          </div>

          {sourceNotice ? (
            <div style={{ padding: '8px 12px', background: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa', borderRadius: '6px', fontSize: '13px' }}>
              {sourceNotice}
            </div>
          ) : null}

          <div style={{ marginTop: '10px' }}>
            <h5 style={{ fontSize: '13px', fontWeight: 600, margin: '0 0 10px', color: 'var(--text-muted)' }}>
              Uploaded Documents ({(project.documents || []).length})
            </h5>

            {(project.documents || []).length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                No documents uploaded yet.
              </p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(project.documents || []).map((doc) => (
                  <li
                    key={doc.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      background: 'var(--surface)',
                      borderRadius: 'var(--radius-chip)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '16px' }}>📄</span>
                      <div>
                        <strong style={{ fontSize: '13px', color: 'var(--text)', display: 'block' }}>
                          {doc.name}
                        </strong>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {doc.sizeBytes ? `${Math.round(doc.sizeBytes / 1024)} KB • ` : ''}
                          Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                          {doc.extractedText ? ` • ${doc.extractedText.length} chars parsed` : ''}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        if (confirm(`Delete document "${doc.name}"?`)) {
                          await window.api.dashboard.deleteDocument({
                            projectId: project.id,
                            documentId: doc.id
                          })
                          await useDashboardStore.getState().loadSnapshot()
                        }
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        fontSize: '14px',
                        padding: '4px 8px'
                      }}
                      title="Delete document"
                    >
                      🗑
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
