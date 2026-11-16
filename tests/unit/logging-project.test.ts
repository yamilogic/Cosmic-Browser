import { describe, expect, it, beforeEach } from 'vitest'
import { log } from '../../src/main/logging'

describe('Project-Scoped Ephemeral Telemetry Logging', () => {
  beforeEach(() => {
    log.clear()
  })

  it('records project-scoped logs with category, level, and cardName', () => {
    log.project(
      'proj-alpha',
      'info',
      'schedule',
      'Triggered 5m schedule tick',
      { tick: 1 },
      'Alpha Card'
    )
    log.project(
      'proj-beta',
      'warn',
      'throttle',
      'Hit rate limit 429',
      { waitMs: 1200 },
      'Beta Card'
    )

    const alphaLogs = log.getProjectLogs('proj-alpha')
    expect(alphaLogs.length).toBe(1)
    expect(alphaLogs[0].category).toBe('schedule')
    expect(alphaLogs[0].cardName).toBe('Alpha Card')
    expect(alphaLogs[0].projectId).toBe('proj-alpha')

    const betaLogs = log.getProjectLogs('proj-beta')
    expect(betaLogs.length).toBe(1)
    expect(betaLogs[0].category).toBe('throttle')
    expect(betaLogs[0].level).toBe('warn')
  })

  it('filters project logs by category and level', () => {
    log.project('proj-1', 'info', 'scrape', 'Scrape completed: 3 new messages')
    log.project('proj-1', 'warn', 'permission', 'Agent write disabled')
    log.project('proj-1', 'info', 'ai', 'Synthesized AI answer')

    const scrapeLogs = log.getProjectLogs('proj-1', { category: 'scrape' })
    expect(scrapeLogs.length).toBe(1)
    expect(scrapeLogs[0].message).toContain('Scrape completed')

    const warnLogs = log.getProjectLogs('proj-1', { level: 'warn' })
    expect(warnLogs.length).toBe(1)
    expect(warnLogs[0].category).toBe('permission')
  })

  it('clears logs for a specific project without affecting others', () => {
    log.project('proj-1', 'info', 'a2a', 'A2A task dispatched')
    log.project('proj-2', 'info', 'a2a', 'A2A task dispatched')

    log.clearProjectLogs('proj-1')
    expect(log.getProjectLogs('proj-1').length).toBe(0)
    expect(log.getProjectLogs('proj-2').length).toBe(1)
  })
})
