import { app, session, type WebContentsView } from 'electron'
import { join } from 'node:path'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import type { AppId } from '../../shared/types'
import { log } from '../logging'
import { partitionForCard, isTeamsSignedInUrl } from './session-partition'
import { VERIFY_TEAMS_SESSION_SCRIPT } from './teams-first-login-flow'
import { VERIFY_WHATSAPP_SESSION_SCRIPT } from './whatsapp-login-flow'

export function detectCardPartitionSlackTeam(
  projectId: string
): { teamId: string; teamName: string } | null {
  try {
    const partDir = join(
      app.getPath('userData'),
      'Partitions',
      `card-${projectId}-slack`,
      'Local Storage',
      'leveldb'
    )
    if (!existsSync(partDir)) return null
    const files = readdirSync(partDir)
    for (const f of files) {
      if (!f.endsWith('.ldb') && !f.endsWith('.log')) continue
      try {
        const content = readFileSync(join(partDir, f), 'latin1')
        const match = /"(T0[A-Z0-9]+)":\{[^}]*"name":"([^"]+)"/.exec(content)
        if (match && match[1] && match[2]) {
          return { teamId: match[1], teamName: match[2] }
        }
        const idMatch = /(T0[A-Z0-9]{7,})/.exec(content)
        if (idMatch && idMatch[1]) {
          return { teamId: idMatch[1], teamName: 'Slack Workspace' }
        }
      } catch {
        /* ignore file read error */
      }
    }
  } catch (err) {
    log.debug('detectCardPartitionSlackTeam error', { projectId, err: String(err) })
  }
  return null
}

export async function checkCardSessionAuthenticated(
  projectId: string,
  appId: AppId = 'slack',
  existingView?: WebContentsView
): Promise<boolean> {
  const partition = partitionForCard(projectId, appId)

  if (appId === 'slack') {
    try {
      const sess = session.fromPartition(partition)
      const cookies = await sess.cookies.get({ domain: '.slack.com' })
      const hasAuthCookie = cookies.some(
        (c) => (c.name === 'd' || c.name === 'd-s') && Boolean(c.value)
      )
      if (hasAuthCookie) return true
    } catch {}

    if (existingView && !existingView.webContents.isDestroyed()) {
      const url = existingView.webContents.getURL() || ''
      if (url.includes('/client/T') && !url.includes('/client/team')) {
        return true
      }
    }
    return false
  }

  if (appId === 'teams') {
    if (existingView && !existingView.webContents.isDestroyed()) {
      const url = existingView.webContents.getURL() || ''
      if (isTeamsSignedInUrl(url)) {
        try {
          const ok = await existingView.webContents.executeJavaScript(
            VERIFY_TEAMS_SESSION_SCRIPT,
            true
          )
          if (ok === true) return true
        } catch {}
      }
    }

    try {
      const sess = session.fromPartition(partition)
      const cookies = await sess.cookies.get({})
      const hasMsCookie = cookies.some((c) => {
        const dom = (c.domain || '').toLowerCase()
        if (
          !/(?:^|\.)(?:microsoft\.com|microsoftonline\.com|live\.com|teams\.microsoft\.com)$/i.test(
            dom
          )
        ) {
          return false
        }
        const name = (c.name || '').toUpperCase()
        return (
          name === 'ESTSAUTH' ||
          name === 'ESTSAUTHPERSISTENT' ||
          name === 'AUTHTOKEN' ||
          name === 'SKYPETOKEN_ASM' ||
          name === 'SSOCOOKIEPPU' ||
          name === 'WLSSC' ||
          (dom.includes('teams.microsoft.com') && Boolean(c.value))
        )
      })
      if (hasMsCookie) return true
    } catch {}

    return false
  }

  if (appId === 'whatsapp') {
    if (existingView && !existingView.webContents.isDestroyed()) {
      try {
        const ok = await existingView.webContents.executeJavaScript(
          VERIFY_WHATSAPP_SESSION_SCRIPT,
          true
        )
        if (ok === true) return true
      } catch {}
    }

    try {
      const sess = session.fromPartition(partition)
      const cookies = await sess.cookies.get({})
      const hasWaCookie = cookies.some((c) => {
        const dom = (c.domain || '').toLowerCase()
        return (
          (dom.includes('whatsapp.com') || dom.includes('wa.me')) &&
          (c.name === 'wa_ul' || Boolean(c.value))
        )
      })
      if (hasWaCookie) return true
    } catch {}

    return false
  }

  return false
}
