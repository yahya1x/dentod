import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { getPatients } from '@/app/(tenant)/patients/actions'
import { getServicesForInvoice, getNextInvoiceNumber } from '../actions'

export const metadata: Metadata = { title: 'New Invoice' }
import { InvoiceForm } from './invoice-form'

export default async function NewInvoicePage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'billing')

  const [patients, services, invoiceNumber] = await Promise.all([
    getPatients(),
    getServicesForInvoice(),
    getNextInvoiceNumber(tenant.schema),
  ])

  return (
    <InvoiceForm
      patients={patients}
      services={services}
      invoiceNumber={invoiceNumber}
    />
  )
}
