import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { getPatientBookings } from './actions'
import { PortalClient } from './portal-client'

export const metadata: Metadata = { title: 'Patient Portal' }

export default async function PortalPage() {
  const session = await auth()
  if (!session?.user || session.user.role !== 'patient') redirect('/portal/login')

  const h = await headers()
  const schema = h.get('x-tenant-schema') ?? ''
  const tenantName = h.get('x-tenant-name') ?? 'Clinic'
  const tenantLogo = h.get('x-tenant-logo') ?? ''
  const primaryColor = h.get('x-tenant-primary') ?? '#6366f1'

  const bookings = await getPatientBookings()

  return (
    <PortalClient
      schema={schema}
      clinicName={tenantName}
      logoUrl={tenantLogo}
      primaryColor={primaryColor}
      patientName={session.user.name ?? 'Patient'}
      bookings={bookings}
    />
  )
}
