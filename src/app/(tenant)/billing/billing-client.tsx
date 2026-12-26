'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, Eye } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { DataTable } from '@/components/data-table'
import type { InvoiceRow } from './actions'

interface BillingClientProps {
  invoices: InvoiceRow[]
}

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'partially_paid', label: 'Partial' },
  { value: 'paid', label: 'Paid' },
]

function invoiceStatusBadge(status: string) {
  switch (status) {
    case 'draft':
      return <Badge className="bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-100">Draft</Badge>
    case 'sent':
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">Sent</Badge>
    case 'partially_paid':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100">Partial</Badge>
    case 'paid':
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">Paid</Badge>
    case 'overdue':
      return <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100">Overdue</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
}

export function BillingClient({ invoices }: BillingClientProps) {
  const router = useRouter()
  const [statusTab, setStatusTab] = useState('all')

  const filtered = statusTab === 'all'
    ? invoices
    : invoices.filter((inv) => inv.display_status === statusTab)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Billing</h1>
          <p className="text-[14px] text-slate-400 font-medium mt-0.5">
            {invoices.length} invoice{invoices.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button size="sm" nativeButton={false} render={<Link href="/billing/new" />}>
          <Plus className="w-4 h-4" />
          New Invoice
        </Button>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-1 mb-4 border-b border-slate-200">
        {STATUS_TABS.map((tab) => {
          const count = tab.value === 'all'
            ? invoices.length
            : invoices.filter((i) => i.display_status === tab.value).length
          return (
            <button
              key={tab.value}
              onClick={() => setStatusTab(tab.value)}
              className={`px-3 py-2 text-[13px] font-medium border-b-2 transition-colors -mb-px ${
                statusTab === tab.value
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
              {count > 0 && (
                <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  statusTab === tab.value ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'
                }`}>
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <DataTable
        columns={[
          {
            key: 'invoice_number',
            header: 'Invoice #',
            render: (row) => (
              <span className="font-mono font-semibold text-slate-800 text-[13px]">
                {row.invoice_number as string}
              </span>
            ),
          },
          {
            key: 'patient_name',
            header: 'Patient',
            render: (row) => (
              <span className="font-medium text-slate-900">{row.patient_name as string}</span>
            ),
          },
          {
            key: 'issued_at',
            header: 'Date',
            render: (row) => (
              <span className="text-slate-500 text-[13px]">{fmtDate(row.issued_at as string)}</span>
            ),
          },
          {
            key: 'total',
            header: 'Amount',
            render: (row) => (
              <div>
                <span className="font-semibold text-slate-900">{fmt(row.total as number)}</span>
                {(row.paid_amount as number) > 0 && (row.paid_amount as number) < (row.total as number) && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {fmt(row.paid_amount as number)} paid
                  </p>
                )}
              </div>
            ),
          },
          {
            key: 'display_status',
            header: 'Status',
            render: (row) => invoiceStatusBadge(row.display_status as string),
          },
          {
            key: 'actions',
            header: '',
            className: 'w-16 text-right',
            render: (row) => (
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false} render={<Link href={`/billing/${row.id as string}`} />}
              >
                <Eye className="w-3.5 h-3.5" />
              </Button>
            ),
          },
        ]}
        data={filtered as unknown as Record<string, unknown>[]}
        searchKey="patient_name"
        searchPlaceholder="Search by patient..."
        onRowClick={(row) => router.push(`/billing/${row.id as string}`)}
      />
    </div>
  )
}
