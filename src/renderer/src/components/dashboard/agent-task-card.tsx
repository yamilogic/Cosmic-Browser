import React from 'react'
import type { A2ATaskEvent, A2AResultEvent } from '../../lib/a2a-bus'

interface A2ADispatchCardProps {
  task: A2ATaskEvent
}

export const A2ADispatchCard: React.FC<A2ADispatchCardProps> = ({ task }) => {
  const platColor =
    task.toAgent === 'teams' ? '#3b82f6' : task.toAgent === 'whatsapp' ? '#22c55e' : '#a855f7'
  const platIcon =
    task.toAgent === 'teams' ? '👥' : task.toAgent === 'whatsapp' ? '📱' : '⚡'
  const agentTitle =
    task.toAgent === 'teams'
      ? 'Teams Agent'
      : task.toAgent === 'whatsapp'
        ? 'WhatsApp Agent'
        : 'Slack Agent'

  return (
    <div
      style={{
        marginTop: 8,
        marginBottom: 8,
        padding: '10px 14px',
        borderRadius: 8,
        background: 'rgba(30, 41, 59, 0.75)',
        border: `1px solid ${platColor}44`,
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 14 }}>📤</span>
          <span style={{ fontSize: 11, fontWeight: 700, color: platColor, textTransform: 'uppercase' }}>
            A2A Delegation · Sent to {agentTitle}
          </span>
        </div>
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            padding: '1px 6px',
            borderRadius: 4,
            background: `${platColor}22`,
            color: platColor,
            border: `1px solid ${platColor}55`
          }}
        >
          {platIcon} {task.toAgent.toUpperCase()}
        </span>
      </div>

      <div style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.4 }}>
        <span style={{ color: '#94a3b8' }}>Target:</span>{' '}
        <strong style={{ color: '#38bdf8' }}>#{task.channel || 'general'}</strong> ·{' '}
        <span style={{ color: '#94a3b8' }}>Command:</span>{' '}
        <code style={{ background: 'rgba(0,0,0,0.3)', padding: '1px 5px', borderRadius: 4, color: '#fde047' }}>
          /{task.command}
        </code>
      </div>

      {task.text ? (
        <div
          style={{
            fontSize: 11.5,
            color: '#cbd5e1',
            background: 'rgba(0,0,0,0.25)',
            padding: '6px 10px',
            borderRadius: 6,
            borderLeft: `3px solid ${platColor}`,
            fontStyle: 'italic'
          }}
        >
          "{task.text}"
        </div>
      ) : null}

      <div style={{ fontSize: 10, color: '#64748b' }}>
        Awaiting autonomous execution by {agentTitle}…
      </div>
    </div>
  )
}

interface A2AReceivedTaskCardProps {
  task: A2ATaskEvent
}

export const A2AReceivedTaskCard: React.FC<A2AReceivedTaskCardProps> = ({ task }) => {
  return (
    <div
      style={{
        marginTop: 8,
        marginBottom: 8,
        padding: '10px 14px',
        borderRadius: 8,
        background: 'rgba(51, 65, 85, 0.45)',
        border: '1px solid rgba(168, 85, 247, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 14 }}>📥</span>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#c084fc', textTransform: 'uppercase' }}>
            Task from Parent Xomni Supervisor
          </span>
        </div>
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            padding: '1px 6px',
            borderRadius: 4,
            background: 'rgba(168, 85, 247, 0.15)',
            color: '#c084fc',
            border: '1px solid rgba(168, 85, 247, 0.4)'
          }}
        >
          CREWAI MASTER
        </span>
      </div>

      <div style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.4 }}>
        <span style={{ color: '#94a3b8' }}>Channel:</span>{' '}
        <strong style={{ color: '#38bdf8' }}>#{task.channel || 'general'}</strong> ·{' '}
        <span style={{ color: '#94a3b8' }}>Task:</span>{' '}
        <code style={{ background: 'rgba(0,0,0,0.3)', padding: '1px 5px', borderRadius: 4, color: '#fde047' }}>
          /{task.command}
        </code>
      </div>

      {task.text ? (
        <div
          style={{
            fontSize: 11.5,
            color: '#cbd5e1',
            background: 'rgba(0,0,0,0.25)',
            padding: '6px 10px',
            borderRadius: 6,
            borderLeft: '3px solid #a855f7',
            fontStyle: 'italic'
          }}
        >
          "{task.text}"
        </div>
      ) : null}

      <div style={{ fontSize: 10, color: '#10b981', display: 'flex', alignItems: 'center', gap: 4 }}>
        <span>⚡</span> Executing task and reporting result to Xomni…
      </div>
    </div>
  )
}

interface A2AResultCardProps {
  result: A2AResultEvent
}

export const A2AResultCard: React.FC<A2AResultCardProps> = ({ result }) => {
  const isOk = result.ok
  const platColor =
    result.fromAgent === 'teams' ? '#3b82f6' : result.fromAgent === 'whatsapp' ? '#22c55e' : '#a855f7'
  const agentTitle =
    result.fromAgent === 'teams'
      ? 'Teams Agent'
      : result.fromAgent === 'whatsapp'
        ? 'WhatsApp Agent'
        : 'Slack Agent'

  return (
    <div
      style={{
        marginTop: 8,
        marginBottom: 8,
        padding: '10px 14px',
        borderRadius: 8,
        background: isOk ? 'rgba(6, 78, 59, 0.25)' : 'rgba(127, 29, 29, 0.25)',
        border: isOk ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(239, 68, 68, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 14 }}>{isOk ? '✅' : '⚠️'}</span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: isOk ? '#34d399' : '#f87171',
              textTransform: 'uppercase'
            }}
          >
            A2A Result · {agentTitle}
          </span>
        </div>
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            padding: '1px 6px',
            borderRadius: 4,
            background: `${platColor}22`,
            color: platColor,
            border: `1px solid ${platColor}55`
          }}
        >
          {isOk ? 'COMPLETED' : 'FAILED'}
        </span>
      </div>

      <div style={{ fontSize: 12, color: isOk ? '#e2e8f0' : '#fca5a5' }}>
        {result.summary}
      </div>

      {result.detail ? (
        <div
          style={{
            fontSize: 11,
            color: '#cbd5e1',
            background: 'rgba(0,0,0,0.25)',
            padding: '6px 10px',
            borderRadius: 6,
            borderLeft: `3px solid ${platColor}`
          }}
        >
          {result.detail}
        </div>
      ) : null}

      <div style={{ fontSize: 10, color: '#64748b' }}>
        Finished at {new Date(result.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </div>
    </div>
  )
}
