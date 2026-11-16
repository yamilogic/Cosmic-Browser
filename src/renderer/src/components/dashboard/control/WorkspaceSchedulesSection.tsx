import React from 'react'

export interface WorkspaceSchedulesSectionProps {
  scheduleEnabled: boolean
  intervalMinutes: number
  savingSchedule: boolean
  manualSyncing: boolean
  onManualScrapeNow: () => void | Promise<void>
  onUpdateSchedule: (enabled: boolean, minutes: number) => void | Promise<void>
}

export const WorkspaceSchedulesSection: React.FC<WorkspaceSchedulesSectionProps> = ({
  scheduleEnabled,
  intervalMinutes,
  savingSchedule,
  manualSyncing,
  onManualScrapeNow,
  onUpdateSchedule
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 840 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
          Scrape Schedules &amp; Automation
        </h3>
        <p style={{ margin: '4px 0 0', fontSize: 12, color: '#94a3b8' }}>
          Configure automatic background polling frequency or immediately trigger a fresh scrape to
          update the entire dashboard.
        </p>
      </div>

      {/* Manual Trigger Card */}
      <div
        style={{
          padding: 20,
          borderRadius: 10,
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 650, color: '#f8fafc' }}>Manual Scrape Now</div>
          <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
            Immediately scrapes messages from all selected channels for this workspace and refreshes
            insights across cards.
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void onManualScrapeNow()}
          disabled={manualSyncing}
          style={{
            padding: '8px 20px',
            fontSize: 13,
            fontWeight: 650,
            background: '#6366f1',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            cursor: manualSyncing ? 'not-allowed' : 'pointer'
          }}
        >
          {manualSyncing ? 'Scraping in progress…' : '▶ Scrape Now'}
        </button>
      </div>

      {/* Automatic Scheduling Card */}
      <div
        style={{
          padding: 20,
          borderRadius: 10,
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 650, color: '#f8fafc' }}>
              Automatic Background Scrape
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
              When enabled, the app automatically runs incremental message capture at the selected
              frequency.
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onUpdateSchedule(!scheduleEnabled, intervalMinutes)}
            disabled={savingSchedule}
            style={{
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 650,
              borderRadius: 6,
              border: `1px solid ${scheduleEnabled ? 'rgba(74, 222, 128, 0.4)' : 'rgba(255, 255, 255, 0.15)'}`,
              background: scheduleEnabled
                ? 'rgba(74, 222, 128, 0.15)'
                : 'rgba(255, 255, 255, 0.05)',
              color: scheduleEnabled ? '#4ade80' : '#94a3b8',
              cursor: 'pointer'
            }}
          >
            {scheduleEnabled ? '● AUTO SCRAPE: ON' : '○ AUTO SCRAPE: OFF'}
          </button>
        </div>

        {/* Interval Dropdown */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            paddingTop: 10,
            borderTop: '1px solid rgba(255, 255, 255, 0.06)'
          }}
        >
          <span style={{ fontSize: 13, color: '#cbd5e1', fontWeight: 500 }}>
            Scrape Frequency:
          </span>
          <select
            value={intervalMinutes}
            disabled={savingSchedule || !scheduleEnabled}
            onChange={(e) => void onUpdateSchedule(scheduleEnabled, Number(e.target.value))}
            style={{
              padding: '6px 12px',
              background: '#1e293b',
              color: '#f8fafc',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              cursor: scheduleEnabled ? 'pointer' : 'not-allowed'
            }}
          >
            <option value={0.083}>Every 5 seconds (⚡ Ultra-Rapid)</option>
            <option value={0.167}>Every 10 seconds (⚡ Rapid)</option>
            <option value={0.25}>Every 15 seconds (⚡ Rapid)</option>
            <option value={0.333}>Every 20 seconds (⚡ Standard)</option>
            <option value={0.5}>Every 30 seconds</option>
            <option value={1}>Every 1 minute</option>
            <option value={5}>Every 5 minutes</option>
            <option value={10}>Every 10 minutes</option>
            <option value={15}>Every 15 minutes</option>
            <option value={30}>Every 30 minutes</option>
            <option value={60}>Every 60 minutes (1 hour)</option>
          </select>
          <span style={{ fontSize: 12, color: '#64748b' }}>
            {scheduleEnabled
              ? intervalMinutes < 1
                ? `Next cycle in ~${Math.round(intervalMinutes * 60)} seconds.`
                : `Next cycle in ~${intervalMinutes} minutes.`
              : 'Automation is currently paused.'}
          </span>
        </div>
        {scheduleEnabled && (
          <div
            style={{
              fontSize: 12,
              color: '#38bdf8',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <span>🛡️</span>
            <span>
              <strong>Smart Offline &amp; 24–40h Catch-Up Active:</strong> When your computer turns
              back on after being off or closed, any missed messages are automatically caught up and
              deduplicated without missing history.
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
