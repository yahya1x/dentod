import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { getInvoices } from './actions'
import { BillingClient } from './billing-client'

export const metadata: Metadata = { title: 'Billing' }

export default async function BillingPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'billing')

  const invoices = await getInvoices()

  return <BillingClient invoices={invoices} />
}
