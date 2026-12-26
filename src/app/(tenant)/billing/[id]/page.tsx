import type { Metadata } from 'next'
import { redirect, notFound } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { getInvoiceDetail } from '../actions'
import { InvoiceDetail } from './invoice-detail'

export const metadata: Metadata = { title: 'Invoice' }

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await auth()
  if (!session?.user) redirect('/login')

  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'billing')

  const invoice = await getInvoiceDetail(id)
  if (!invoice) notFound()

  return (
    <InvoiceDetail
      invoice={invoice}
      clinicName={tenant.name}
    />
  )
}
