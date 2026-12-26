'use client'

import { useState, useEffect, useTransition } from 'react'
import Link from 'next/link'
import { Download, ChevronDown, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { getAgingReport } from '@/app/(tenant)/reports/actions'
import { generateCSV, downloadCSV } from '@/lib/csv-export'
import type { AgingBucket } from '@/app/(tenant)/reports/actions'

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
}

const BUCKET_COLORS = [
  'bg-emerald-100 text-emerald-700 border-emerald-200',
  'bg-amber-100 text-amber-700 border-amber-200',
  'bg-orange-100 text-orange-700 border-orange-200',
  'bg-red-100 text-red-700 border-red-200',
]

export function AgingReport() {
  const [buckets, setBuckets] = useState<AgingBucket[]>([])
  const [expanded, setExpanded] = useState<Record<number, boolean>>({})
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    startTransition(async () => {
      try {
        const result = await getAgingReport()
        setBuckets(result)
        // Expand first non-empty bucket by default
        const first = result.findIndex((b) => b.invoices.length > 0)
        if (first >= 0) setExpanded({ [first]: true })
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load aging report')
      }
    })
  }, [])

  function toggleExpanded(i: number) {
    setExpanded((prev) => ({ ...prev, [i]: !prev[i] }))
  }

  function handleExport() {
    const allInvoices = buckets.flatMap((b) =>
      b.invoices.map((inv) => ({
        ...inv,
        bucket: b.label,
      })),
    )
    const csv = generateCSV(
      ['Bucket', 'Invoice #', 'Patient', 'Total', 'Paid', 'Balance', 'Days Outstanding', 'Due Date'],
      allInvoices.map((inv) => [
        inv.bucket,
        inv.invoice_number,
        inv.patient_name,
        inv.total,
        inv.paid_amount,
        inv.balance,
        inv.days_outstanding,
        inv.due_date ?? '',
      ]),
    )
    downloadCSV(csv, 'aging-report.csv')
  }

  const totalOutstanding = buckets.reduce((sum, b) => sum + b.total, 0)

  if (pending) {
    return (
      <div className="flex items-center gap-2 text-[13px] text-slate-400">
        <span className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
        Loading...
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex-1 mr-4">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-1">Total Outstanding</p>
          <p className="text-2xl font-bold text-slate-900">{fmt(totalOutstanding)}</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} disabled={totalOutstanding === 0}>
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </Button>
      </div>

      {/* Bucket summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {buckets.map((bucket, i) => (
          <button
            key={i}
            onClick={() => toggleExpanded(i)}
            className={`text-left p-4 rounded-xl border transition-all ${BUCKET_COLORS[i]} ${
              expanded[i] ? 'ring-2 ring-offset-1 ring-current' : ''
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider opacity-70 mb-1">{bucket.label}</p>
            <p className="text-xl font-bold">{fmt(bucket.total)}</p>
            <p className="text-[12px] opacity-70 mt-0.5">
              {bucket.invoices.length} invoice{bucket.invoices.length !== 1 ? 's' : ''}
            </p>
          </button>
        ))}
      </div>

      {/* Expanded bucket details */}
      {buckets.map((bucket, i) => (
        expanded[i] && bucket.invoices.length > 0 && (
          <div key={i} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <button
              onClick={() => toggleExpanded(i)}
              className="w-full flex items-center justify-between px-5 py-3 border-b border-slate-100 hover:bg-slate-50/60 transition-colors"
            >
              <h3 className="text-[13px] font-semibold text-slate-700">{bucket.label}</h3>
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-bold text-slate-900">{fmt(bucket.total)}</span>
                {expanded[i] ? (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                )}
              </div>
            </button>
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50/60 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="text-left px-5 py-2">Invoice #</th>
                  <th className="text-left px-3 py-2">Patient</th>
                  <th className="text-center px-3 py-2">Days</th>
                  <th className="text-right px-3 py-2">Total</th>
                  <th className="text-right px-5 py-2">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bucket.invoices.map((inv) => (
                  <tr key={inv.id} className="text-[13px] hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-2.5">
                      <Link
                        href={`/billing/${inv.id}`}
                        className="font-mono font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        {inv.invoice_number}
                      </Link>
                      <p className="text-[11px] text-slate-400 mt-0.5">{fmtDate(inv.issued_at)}</p>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">{inv.patient_name}</td>
                    <td className="px-3 py-2.5 text-center text-slate-500">{inv.days_outstanding}</td>
                    <td className="px-3 py-2.5 text-right text-slate-500">{fmt(inv.total)}</td>
                    <td className="px-5 py-2.5 text-right font-semibold text-red-600">{fmt(inv.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ))}

      {totalOutstanding === 0 && !pending && (
        <div className="text-center py-12 text-slate-400">
          <p className="text-[15px] font-semibold">No outstanding invoices</p>
          <p className="text-[13px] mt-1">All invoices are paid.</p>
        </div>
      )}
    </div>
  )
}
