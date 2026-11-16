import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { IpcChannels } from '../../../src/shared/ipc-contract'

/**
 * T02 characterization: every IpcChannels entry is wired in BOTH the preload bridge and the
 * main process. Today's known drift is pinned exactly, so NEW drift fails this test and FIXED
 * drift forces the list below to shrink. T05 (single IPC declaration) is expected to make the
 * known lists empty.
 */
const SRC = resolve(__dirname, '../../../src')

function readTree(dir: string): string {
  let out = ''
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out += readTree(p)
    else if (/\.(ts|tsx)$/.test(name)) out += readFileSync(p, 'utf8') + '\n'
  }
  return out
}

const preloadText = readTree(join(SRC, 'preload'))
const mainText = readTree(join(SRC, 'main'))
const keys = Object.keys(IpcChannels)
const refs = (text: string, key: string): boolean =>
  new RegExp(`IpcChannels\\.${key}\\b`).test(text)

/** Declared in the contract but referenced nowhere (dead channel). */
const KNOWN_UNUSED = ['DashboardValidateManualToken']

/**
 * Company channels are registered in main via a second, duplicated constant object
 * (CompanyIpcChannels in company.ipc.ts) instead of IpcChannels. Strings must stay equal.
 */
const COMPANY_KEYS = ['CompanyList', 'CompanyGet', 'CompanyCreate', 'CompanyUpdate', 'CompanyDelete']

describe('IPC channel parity (current state)', () => {
  it('contract channels are unique strings', () => {
    const values = Object.values(IpcChannels)
    expect(new Set(values).size).toBe(values.length)
  })

  it('every channel is referenced by the preload bridge, except the known unused ones', () => {
    const missing = keys.filter((k) => !refs(preloadText, k))
    expect(missing.sort()).toEqual([...KNOWN_UNUSED].sort())
  })

  it('every channel is referenced by main, except unused ones and the Company set', () => {
    const missing = keys.filter((k) => !refs(mainText, k))
    expect(missing.sort()).toEqual([...KNOWN_UNUSED, ...COMPANY_KEYS].sort())
  })

  it('the duplicated CompanyIpcChannels strings in main equal the contract strings', () => {
    const companyIpc = readFileSync(join(SRC, 'main/ipc/company.ipc.ts'), 'utf8')
    for (const key of COMPANY_KEYS) {
      const value = (IpcChannels as Record<string, string>)[key]
      expect(companyIpc, `company.ipc.ts must register '${value}'`).toContain(`'${value}'`)
    }
  })
})
