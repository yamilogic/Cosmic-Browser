// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import type { Company, UpdateCompanyPayload } from '../../company-contract'

export interface CompanyApi {
  list: () => Promise<Company[]>
  get: (id: string) => Promise<Company | null>
  create: (name: string) => Promise<Company>
  update: (id: string, updates: UpdateCompanyPayload) => Promise<Company>
  delete: (id: string) => Promise<boolean>
}
