import { headers } from 'next/headers'

export async function getTenantFromHeaders() {
  const h = await headers()
  return {
    id: h.get('x-tenant-id'),
    schema: h.get('x-tenant-schema'),
    name: h.get('x-tenant-name'),
    primaryColor: h.get('x-tenant-primary'),
    secondaryColor: h.get('x-tenant-secondary'),
    mode: h.get('x-tenant-mode'),
    logo: h.get('x-tenant-logo'),
    modules: h.get('x-tenant-modules')?.split(',').filter(Boolean) ?? [],
    multiDoctor: h.get('x-tenant-multi-doctor') === 'true',
    bookingFlow: h.get('x-tenant-booking-flow'),
  }
}
