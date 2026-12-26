'use client'

import { useState, useEffect, useTransition } from 'react'
import Link from 'next/link'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { getInsuranceClaims } from '@/app/(tenant)/reports/actions'
import { generateCSV, downloadCSV } from '@/lib/csv-export'
import type { InsuranceClaim } from '@/app/(tenant)/reports/actions'

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'paid':
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">Paid</Badge>
    case 'partially_paid':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100">Partial</Badge>
    case 'sent':
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">Sent</Badge>
    case 'overdue':
      return <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100">Overdue</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

export function InsuranceClaims() {
  const [claims, setClaims] = useState<InsuranceClaim[]>([])
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    startTransition(async () => {
      try {
        const result = await getInsuranceClaims()
        setClaims(result)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load insurance claims')
      }
    })
  }, [])

  function handleExport() {
    const csv = generateCSV(
      ['Invoice #', 'Patient', 'Total', 'Insurance Amount', 'Status', 'Date'],
      claims.map((c) => [c.invoice_number, c.patient_name, c.total, c.insurance_amount, c.status, fmtDate(c.issued_at)]),
    )
    downloadCSV(csv, 'insurance-claims.csv')
  }

  const totalInsurance = claims.reduce((sum, c) => sum + c.insurance_amount, 0)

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
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-1">Total Insurance Amount</p>
          <p className="text-2xl font-bold text-slate-900">{fmt(totalInsurance)}</p>
          <p className="text-[12px] text-slate-400 mt-0.5">{claims.length} claim{claims.length !== 1 ? 's' : ''}</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} disabled={claims.length === 0}>
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </Button>
      </div>

      {claims.length === 0 ? (
        <div className="text-center py-12 text-slate-400">
          <p className="text-[15px] font-semibold">No insurance claims</p>
          <p className="text-[13px] mt-1">Invoices with a discount (insurance amount) will appear here.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50/60 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                <th className="text-left px-5 py-2.5">Invoice #</th>
                <th className="text-left px-3 py-2.5">Patient</th>
                <th className="text-right px-3 py-2.5">Total</th>
                <th className="text-right px-3 py-2.5">Insurance</th>
                <th className="text-center px-3 py-2.5">Status</th>
                <th className="text-right px-5 py-2.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {claims.map((claim) => (
                <tr key={claim.id} className="text-[13px] hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3">
                    <Link
                      href={`/billing/${claim.id}`}
                      className="font-mono font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      {claim.invoice_number}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-slate-800">{claim.patient_name}</td>
                  <td className="px-3 py-3 text-right font-medium text-slate-900">{fmt(claim.total)}</td>
                  <td className="px-3 py-3 text-right font-semibold text-blue-600">{fmt(claim.insurance_amount)}</td>
                  <td className="px-3 py-3 text-center">
                    <StatusBadge status={claim.display_status} />
                  </td>
                  <td className="px-5 py-3 text-right text-slate-500">{fmtDate(claim.issued_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
