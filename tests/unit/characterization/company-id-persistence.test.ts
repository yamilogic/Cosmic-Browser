import { mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ProfileStore } from '../../../src/main/profiles/profile-store'

/**
 * T02 characterization (BUG-C1): a profile's companyId is attached in memory but
 * normalizeProfile does not copy it when the file is read back, so it is lost after a restart.
 * The failing expectation is wrapped in `it.fails`; when T35 fixes persistence this test will
 * start passing and `it.fails` will flag it, so T35 must flip it to a normal `it`.
 */
describe('Profile companyId persistence (BUG-C1)', () => {
  let dir: string
  let file: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'cosmic-company-persist-'))
    file = join(dir, 'profiles.json')
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('keeps companyId on the same store instance (in-memory cache)', async () => {
    const store = new ProfileStore({ filePath: file })
    const created = await store.create('co@example.com', 'company-1')
    expect(created.companyId).toBe('company-1')
    const listed = await store.list()
    expect(listed.find((p) => p.id === created.id)?.companyId).toBe('company-1')
  })

  it.fails('keeps companyId after a restart (fresh store reading the same file)', async () => {
    const first = new ProfileStore({ filePath: file })
    const created = await first.create('co2@example.com', 'company-2')
    const restarted = new ProfileStore({ filePath: file })
    const listed = await restarted.list()
    expect(listed.find((p) => p.id === created.id)?.companyId).toBe('company-2')
  })
})
