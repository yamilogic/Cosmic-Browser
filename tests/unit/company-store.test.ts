import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { promises as fs } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { CompanyStore } from '../../src/main/company/company-store'

describe('CompanyStore', () => {
  let tempDir: string
  let store: CompanyStore

  beforeEach(async () => {
    tempDir = join(tmpdir(), `cosmic-company-test-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    await fs.mkdir(tempDir, { recursive: true })
    store = new CompanyStore({ baseDir: tempDir })
  })

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true })
  })

  it('creates a company with only a name, generating id and isolated directory', async () => {
    const company = await store.createCompany('Acme Corp')
    expect(company.id).toBeDefined()
    expect(company.name).toBe('Acme Corp')
    expect(company.createdAt).toBeDefined()
    expect(company.updatedAt).toBeDefined()

    // Verify company directory exists
    const companyDir = join(tempDir, 'companies', company.id)
    const stat = await fs.stat(companyDir)
    expect(stat.isDirectory()).toBe(true)

    // Verify listing
    const list = await store.listCompanies()
    expect(list.length).toBe(1)
    expect(list[0].id).toBe(company.id)
    expect(list[0].name).toBe('Acme Corp')
  })

  it('retrieves an existing company by id', async () => {
    const created = await store.createCompany('Orbit Tech')
    const fetched = await store.getCompany(created.id)
    expect(fetched).not.toBeNull()
    expect(fetched?.name).toBe('Orbit Tech')

    const nonExistent = await store.getCompany('non-existent-id')
    expect(nonExistent).toBeNull()
  })

  it('updates company details cleanly', async () => {
    const created = await store.createCompany('Initial Name')
    const updated = await store.updateCompany(created.id, { name: 'Renamed Enterprise' })
    expect(updated.name).toBe('Renamed Enterprise')

    const fetched = await store.getCompany(created.id)
    expect(fetched?.name).toBe('Renamed Enterprise')
  })

  it('deletes a company and retains safety', async () => {
    const company = await store.createCompany('To Delete')
    const deleted = await store.deleteCompany(company.id)
    expect(deleted).toBe(true)

    const list = await store.listCompanies()
    expect(list.length).toBe(0)
  })

  it('rejects creating a company with empty name', async () => {
    await expect(store.createCompany('   ')).rejects.toThrow('Company name is required')
  })
})
