import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule, requireRole } from '@/lib/tenant-helpers'
import { PageHeader } from '@/components/page-header'
import { getServices } from './actions'

export const metadata: Metadata = { title: 'Services' }
import { ServicesClient } from './services-client'

export default async function ServicesPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  requireRole(session.user.role, ['clinic_admin'])

  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'booking_portal')

  const services = await getServices()

  return (
    <>
      <PageHeader
        title="Services"
        description="Manage dental services offered by your clinic"
      />
      <ServicesClient services={services} />
    </>
  )
}
