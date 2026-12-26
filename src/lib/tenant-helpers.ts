import { headers } from 'next/headers'

export interface TenantHeaders {
  tenantId: string
  schema: string
  name: string
  primaryColor: string
  secondaryColor: string
  mode: string
  logoUrl: string
  modules: string[]
  isMultiDoctor: boolean
  bookingFlow: 'doctor_first' | 'single_page'
}

export async function getTenantHeaders(): Promise<TenantHeaders> {
  const h = await headers()
  const schema = h.get('x-tenant-schema') ?? ''
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) {
    throw new Error('Invalid tenant schema')
  }
  return {
    tenantId: h.get('x-tenant-id') ?? '',
    schema,
    name: h.get('x-tenant-name') ?? 'Clinic',
    primaryColor: h.get('x-tenant-primary') ?? '#6366f1',
    secondaryColor: h.get('x-tenant-secondary') ?? '#818cf8',
    mode: h.get('x-tenant-mode') ?? 'light',
    logoUrl: h.get('x-tenant-logo') ?? '',
    modules: h.get('x-tenant-modules')?.split(',').filter(Boolean) ?? [],
    isMultiDoctor: h.get('x-tenant-multi-doctor') === 'true',
    bookingFlow: (h.get('x-tenant-booking-flow') as 'doctor_first' | 'single_page') ?? 'doctor_first',
  }
}

export function requireModule(modules: string[], key: string): void {
  if (!modules.includes(key)) throw new Error(`Module "${key}" is not enabled`)
}

export function requireRole(userRole: string, allowed: string[]): void {
  if (!allowed.includes(userRole)) throw new Error('Permission denied')
}
