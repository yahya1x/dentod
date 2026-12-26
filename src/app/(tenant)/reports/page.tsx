import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { ReportsClient } from './reports-client'

export const metadata: Metadata = { title: 'Reports' }

export default async function ReportsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'financial_reports')

  const allowedRoles = ['clinic_admin', 'billing_staff']
  if (!allowedRoles.includes(session.user.role)) {
    redirect('/dashboard')
  }

  return (
    <ReportsClient
      modules={tenant.modules}
    />
  )
}
