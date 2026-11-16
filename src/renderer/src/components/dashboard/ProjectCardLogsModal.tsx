import React, { useState, useEffect, useRef, useMemo } from 'react'
import type { LogCategory, LogEntry, LogLevel } from '../../../../shared/ipc-contract'

export interface ProjectCardLogsModalProps {
  open: boolean
  onClose: () => void
  projectId?: string
  projectName?: string
}

const CATEGORIES: Array<{ key: LogCategory | 'all'; label: string; icon: string }> = [
  { key: 'all', label: 'All Events', icon: '📋' },
  { key: 'schedule', label: 'Schedules', icon: '⚡' },
  { key: 'scrape', label: 'Scrapes', icon: '🔄' },
  { key: 'ai', label: 'AI & Copilot', icon: '🧠' },
  { key: 'permission', label: 'Permissions', icon: '🔒' },
  { key: 'dispatch', label: 'Dispatches', icon: '📤' },
  { key: 'throttle', label: 'Throttling', icon: '⚠️' },
  { key: 'a2a', label: 'A2A Tasks', icon: '🤖' }
]

export const ProjectCardLogsModal: React.FC<ProjectCardLogsModalProps> = ({
  open,
  onClose,
  projectId,
  projectName
}) => {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [selectedCategory, setSelectedCategory] = useState<LogCategory | 'all'>('all')
  const [selectedLevel, setSelectedLevel] = useState<LogLevel | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [autoScroll, setAutoScroll] = useState(true)
  const logContainerRef = useRef<HTMLDivElement>(null)

  // Load project logs on open
  useEffect(() => {
    if (!open || !projectId) return

    let cancelled = false
    void window.api.logs
      .getProjectLogs(projectId)
      .then((entries) => {
        if (!cancelled) setLogs(entries || [])
      })
      .catch(() => undefined)

    // Listen for live entries belonging to this project
    const unsub = window.api.logs.onLogEntry((entry) => {
      if (entry.projectId === projectId) {
        setLogs((prev) => {
          const next = [...prev, entry]
          return next.slice(-500)
        })
      }
    })

    return () => {
      cancelled = true
      unsub?.()
    }
  }, [open, projectId])

  // Auto-scroll when new logs arrive
  useEffect(() => {
    if (autoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight
    }
  }, [logs, autoScroll])

  const filteredLogs = useMemo(() => {
    return logs.filter((entry) => {
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) return false
      if (selectedLevel !== 'all' && entry.level !== selectedLevel) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchMsg = entry.message.toLowerCase().includes(q)
        const matchCat = entry.category.toLowerCase().includes(q)
        const matchMeta = entry.meta ? JSON.stringify(entry.meta).toLowerCase().includes(q) : false
        if (!matchMsg && !matchCat && !matchMeta) return false
      }
      return true
    })
  }, [logs, selectedCategory, selectedLevel, searchQuery])

  const handleClear = async (): Promise<void> => {
    if (!projectId) return
    await window.api.logs.clearProjectLogs(projectId)
    setLogs([])
  }

  if (!open) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 960,
          height: '85vh',
          maxHeight: 800,
          backgroundColor: '#121319',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 12,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, transparent 100%)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 22 }}>📜</span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                  Project Card Logs
                </h2>
                <span
                  style={{
                    fontSize: 11,
                    padding: '2px 8px',
                    borderRadius: 999,
                    backgroundColor: 'rgba(168, 85, 247, 0.15)',
                    color: '#c084fc',
                    border: '1px solid rgba(168, 85, 247, 0.3)',
                    fontWeight: 600
                  }}
                >
                  {projectName || 'Active Card'}
                </span>
                <span
                  style={{
                    fontSize: 10.5,
                    padding: '2px 8px',
                    borderRadius: 999,
                    backgroundColor: 'rgba(56, 189, 248, 0.1)',
                    color: '#38bdf8',
                    border: '1px solid rgba(56, 189, 248, 0.25)',
                    fontWeight: 500
                  }}
                >
                  ⏳ 15m Sliding Window
                </span>
              </div>
              <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 0 0' }}>
                Ephemeral in-memory telemetry for rate limits, schedules, scrape cycles, AI
                auto-replies, and dispatches.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={handleClear}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#f87171',
                fontSize: 12,
                cursor: 'pointer',
                fontWeight: 600
              }}
              title="Clear all logs for this project card"
            >
              🗑️ Clear Logs
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                border: 'none',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#94a3b8',
                fontSize: 18,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Close"
            >
              ×
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div
          style={{
            padding: '10px 20px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.2)'
          }}
        >
          {/* Category Chips */}
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', flex: 1, paddingBottom: 2 }}>
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setSelectedCategory(c.key)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border:
                    selectedCategory === c.key
                      ? '1px solid #a855f7'
                      : '1px solid rgba(255, 255, 255, 0.08)',
                  backgroundColor:
                    selectedCategory === c.key
                      ? 'rgba(168, 85, 247, 0.2)'
                      : 'rgba(255, 255, 255, 0.03)',
                  color: selectedCategory === c.key ? '#f3e8ff' : '#94a3b8',
                  fontSize: 11.5,
                  cursor: 'pointer',
                  fontWeight: selectedCategory === c.key ? 600 : 500,
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <span>{c.icon}</span>
                <span>{c.label}</span>
              </button>
            ))}
          </div>

          {/* Level Filter */}
          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value as LogLevel | 'all')}
            style={{
              padding: '4px 8px',
              borderRadius: 6,
              backgroundColor: '#1e2029',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#e2e8f0',
              fontSize: 11.5
            }}
          >
            <option value="all">All Levels</option>
            <option value="info">Info</option>
            <option value="warn">Warnings</option>
            <option value="error">Errors</option>
          </select>

          {/* Search Query */}
          <input
            type="text"
            placeholder="Search logs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              backgroundColor: '#1e2029',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#f8fafc',
              fontSize: 11.5,
              width: 140
            }}
          />

          {/* Auto-scroll toggle */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11,
              color: '#94a3b8',
              cursor: 'pointer'
            }}
          >
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
            />
            Auto-scroll
          </label>
        </div>

        {/* Logs list */}
        <div
          ref={logContainerRef}
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '12px 20px',
            fontFamily: 'monospace',
            fontSize: 12,
            lineHeight: 1.5
          }}
        >
          {filteredLogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#64748b' }}>
              <span style={{ fontSize: 32 }}>📜</span>
              <p style={{ marginTop: 8 }}>
                No logs found for this project card in the last 15 minutes.
              </p>
            </div>
          ) : (
            filteredLogs.map((entry) => {
              const levelColor =
                entry.level === 'error' ? '#ef4444' : entry.level === 'warn' ? '#f59e0b' : '#38bdf8'
              const timeStr = new Date(entry.ts).toLocaleTimeString()

              return (
                <div
                  key={entry.id}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 4,
                    marginBottom: 4,
                    backgroundColor: 'rgba(255, 255, 255, 0.02)',
                    borderLeft: `3px solid ${levelColor}`,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10
                  }}
                >
                  <span style={{ color: '#64748b', fontSize: 11, flexShrink: 0 }}>{timeStr}</span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      padding: '1px 6px',
                      borderRadius: 4,
                      backgroundColor: `${levelColor}20`,
                      color: levelColor,
                      flexShrink: 0
                    }}
                  >
                    {entry.category}
                  </span>
                  <div style={{ flex: 1, minWidth: 0, wordBreak: 'break-word', color: '#e2e8f0' }}>
                    <span>{entry.message}</span>
                    {entry.meta ? (
                      <pre
                        style={{
                          margin: '4px 0 0 0',
                          padding: '4px 8px',
                          borderRadius: 4,
                          backgroundColor: 'rgba(0, 0, 0, 0.3)',
                          color: '#94a3b8',
                          fontSize: 11,
                          overflowX: 'auto'
                        }}
                      >
                        {JSON.stringify(entry.meta, null, 2)}
                      </pre>
                    ) : null}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '8px 20px',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 11.5,
            color: '#64748b',
            backgroundColor: 'rgba(0, 0, 0, 0.2)'
          }}
        >
          <span>
            Showing <strong style={{ color: '#cbd5e1' }}>{filteredLogs.length}</strong> of{' '}
            <strong style={{ color: '#cbd5e1' }}>{logs.length}</strong> entries
          </span>
          <span>⚡ Ephemeral 15m in-memory sliding buffer</span>
        </div>
      </div>
    </div>
  )
}
export default ProjectCardLogsModal
