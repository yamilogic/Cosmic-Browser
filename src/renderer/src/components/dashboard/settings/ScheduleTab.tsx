import React from 'react'

export interface ScheduleTabProps {
  startDate: string
  setStartDate: (d: string) => void
  endDate: string
  setEndDate: (d: string) => void
  completion: string
  setCompletion: (c: string) => void
  setScheduleNotice: (n: string | null) => void
  scheduleError: string | null
  scheduleNotice: string | null
  scheduleSaving: boolean
  isScheduleChanged: boolean
  saveSchedule: () => Promise<void>
}

export function ScheduleTab({
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  completion,
  setCompletion,
  setScheduleNotice,
  scheduleError,
  scheduleNotice,
  scheduleSaving,
  isScheduleChanged,
  saveSchedule
}: ScheduleTabProps): React.JSX.Element {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="ws-settings-section">
        <header className="ws-settings-head">
          <h4>Schedule &amp; completion</h4>
          <p>Manual values win over dates and percentages the AI finds in chat.</p>
        </header>
        <div className="ws-settings-grid">
          <label className="ai-settings-field">
            <span>Start date</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value)
                setScheduleNotice(null)
              }}
            />
          </label>
          <label className="ai-settings-field">
            <span>End date / deadline</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value)
                setScheduleNotice(null)
              }}
            />
          </label>
          <label className="ai-settings-field">
            <span>Completion % (0–100)</span>
            <input
              type="number"
              min={0}
              max={100}
              placeholder="auto"
              value={completion}
              onChange={(e) => {
                setCompletion(e.target.value)
                setScheduleNotice(null)
              }}
            />
            <small style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Leave empty to auto-calculate from project activity.
            </small>
          </label>
        </div>
        {scheduleError ? <p className="ai-settings-error">{scheduleError}</p> : null}
        {scheduleNotice ? <p className="ai-settings-notice">{scheduleNotice}</p> : null}
        <div className="ai-settings-actions" style={{ marginTop: '16px' }}>
          <button
            type="button"
            className="dash-primary"
            disabled={scheduleSaving || !isScheduleChanged}
            onClick={() => void saveSchedule()}
          >
            {scheduleSaving ? 'Saving…' : 'Save schedule'}
          </button>
        </div>
      </section>
    </div>
  )
}
