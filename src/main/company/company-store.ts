import { randomUUID } from 'crypto'
import { promises as fs } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import type { Company, UpdateCompanyPayload } from '../../shared/company-contract'

export interface CompanyStoreOptions {
  baseDir?: string
  filePath?: string
}

interface CompaniesFile {
  companies: Company[]
  updatedAt: string
}

export class CompanyStore {
  private readonly baseDir: string
  private readonly filePath: string
  private cache: Company[] | null = null

  constructor(options: CompanyStoreOptions = {}) {
    if (options.baseDir) {
      this.baseDir = options.baseDir
      this.filePath = options.filePath || join(this.baseDir, 'companies.json')
    } else if (options.filePath) {
      this.filePath = options.filePath
      this.baseDir = join(this.filePath, '..')
    } else {
      const userData = app?.getPath ? app.getPath('userData') : join(process.env.HOME || '.', '.config', 'slack-dashboard')
      this.baseDir = userData
      this.filePath = join(this.baseDir, 'companies.json')
    }
  }

  private async load(): Promise<Company[]> {
    if (this.cache) return this.cache
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8')
      const data = JSON.parse(raw) as CompaniesFile
      this.cache = Array.isArray(data.companies) ? data.companies : []
      return this.cache
    } catch {
      this.cache = []
      return this.cache
    }
  }

  private async save(companies: Company[]): Promise<void> {
    this.cache = companies
    await fs.mkdir(this.baseDir, { recursive: true })
    const payload: CompaniesFile = {
      companies,
      updatedAt: new Date().toISOString()
    }
    const tempFile = `${this.filePath}.tmp.${Date.now()}`
    await fs.writeFile(tempFile, JSON.stringify(payload, null, 2), 'utf-8')
    await fs.rename(tempFile, this.filePath)
  }

  async listCompanies(): Promise<Company[]> {
    return this.load()
  }

  async getCompany(id: string): Promise<Company | null> {
    const list = await this.load()
    return list.find((c) => c.id === id) || null
  }

  async createCompany(name: string): Promise<Company> {
    const trimmed = name?.trim()
    if (!trimmed) {
      throw new Error('Company name is required')
    }

    const companies = await this.load()
    const now = new Date().toISOString()
    const companyId = randomUUID()

    const newCompany: Company = {
      id: companyId,
      name: trimmed,
      createdAt: now,
      updatedAt: now,
      globalSettings: {
        observabilityConfig: {
          retentionDays: 30,
          enabled: true
        }
      }
    }

    // Auto-scaffold isolated company workspace directory
    const companyDir = join(this.baseDir, 'companies', companyId)
    await fs.mkdir(companyDir, { recursive: true })

    companies.push(newCompany)
    await this.save(companies)
    return newCompany
  }

  async updateCompany(id: string, updates: UpdateCompanyPayload): Promise<Company> {
    const companies = await this.load()
    const idx = companies.findIndex((c) => c.id === id)
    if (idx === -1) {
      throw new Error(`Company ${id} not found`)
    }

    const target = companies[idx]
    const updated: Company = {
      ...target,
      ...(updates.name ? { name: updates.name.trim() } : {}),
      ...(updates.defaultProfileId ? { defaultProfileId: updates.defaultProfileId } : {}),
      ...(updates.globalSettings
        ? {
            globalSettings: {
              ...target.globalSettings,
              ...updates.globalSettings
            }
          }
        : {}),
      updatedAt: new Date().toISOString()
    }

    companies[idx] = updated
    await this.save(companies)
    return updated
  }

  async deleteCompany(id: string): Promise<boolean> {
    const companies = await this.load()
    const filtered = companies.filter((c) => c.id !== id)
    if (filtered.length === companies.length) {
      return false
    }

    await this.save(filtered)
    // Clean up isolated company folder safely
    try {
      const companyDir = join(this.baseDir, 'companies', id)
      await fs.rm(companyDir, { recursive: true, force: true })
    } catch {
      // ignore directory cleanup error
    }
    return true
  }
}
