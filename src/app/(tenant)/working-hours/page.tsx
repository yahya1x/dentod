import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule, requireRole } from '@/lib/tenant-helpers'
import { PageHeader } from '@/components/page-header'
import { getWorkingHours, getDoctors } from './actions'

export const metadata: Metadata = { title: 'Working Hours' }
import { HoursGrid } from './hours-grid'

export default async function WorkingHoursPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  requireRole(session.user.role, ['clinic_admin'])

  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'booking_portal')

  const [rows, doctors] = await Promise.all([
    getWorkingHours(),
    getDoctors(),
  ])

  return (
    <>
      <PageHeader
        title="Working Hours"
        description="Set clinic hours and individual doctor schedules"
      />
      <HoursGrid rows={rows} doctors={doctors} />
    </>
  )
}
