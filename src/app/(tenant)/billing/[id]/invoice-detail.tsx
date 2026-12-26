'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ArrowLeft, Printer, CheckCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { PaymentForm } from '@/components/billing/payment-form'
import { InvoicePrint } from '@/components/billing/invoice-print'
import { recordPayment, updateInvoiceStatus } from '../actions'
import type { InvoiceDetailRow } from '../actions'

interface InvoiceDetailProps {
  invoice: InvoiceDetailRow
  clinicName: string
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
}

function fmtMethod(m: string) {
  const map: Record<string, string> = {
    cash: 'Cash',
    card: 'Card',
    bank_transfer: 'Bank Transfer',
    insurance: 'Insurance',
  }
  return map[m] ?? m
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'draft':
      return <Badge className="bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-100">Draft</Badge>
    case 'sent':
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">Sent</Badge>
    case 'partially_paid':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100">Partially Paid</Badge>
    case 'paid':
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">Paid</Badge>
    case 'overdue':
      return <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100">Overdue</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

export function InvoiceDetail({ invoice, clinicName }: InvoiceDetailProps) {
  const router = useRouter()
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const [printOpen, setPrintOpen] = useState(false)

  const balance = invoice.total - invoice.paid_amount

  function handleMarkSent() {
    startTransition(async () => {
      try {
        await updateInvoiceStatus(invoice.id, 'sent')
        toast.success('Invoice marked as sent')
        router.refresh()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update status')
      }
    })
  }

  function handleMarkPaid() {
    startTransition(async () => {
      try {
        await updateInvoiceStatus(invoice.id, 'paid')
        toast.success('Invoice marked as paid')
        router.refresh()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update status')
      }
    })
  }

  async function handleRecordPayment(
    amount: number,
    method: string,
    reference: string | null,
    notes: string | null,
    paidAt: string,
  ) {
    await recordPayment(invoice.id, amount, method, reference, notes, paidAt)
    setPaymentOpen(false)
    toast.success('Payment recorded')
    router.refresh()
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false} render={<Link href="/billing" />}
            className="mb-2 -ml-2 text-slate-400 hover:text-slate-600"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Billing
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 font-mono">{invoice.invoice_number}</h1>
            <StatusBadge status={invoice.display_status} />
          </div>
          <p className="text-[13px] text-slate-400 mt-0.5">Issued {fmtDate(invoice.issued_at)}</p>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => setPrintOpen(true)}>
            <Printer className="w-4 h-4" />
            Print
          </Button>

          {invoice.display_status === 'draft' && (
            <Button size="sm" onClick={handleMarkSent} disabled={pending}>
              Mark as Sent
            </Button>
          )}

          {(invoice.display_status === 'sent' || invoice.display_status === 'partially_paid' || invoice.display_status === 'overdue') && (
            <>
              <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
                <DialogTrigger render={<Button size="sm" />}>
                  Record Payment
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Record Payment</DialogTitle>
                  </DialogHeader>
                  <PaymentForm
                    balance={balance}
                    onSave={handleRecordPayment}
                    onCancel={() => setPaymentOpen(false)}
                  />
                </DialogContent>
              </Dialog>
              <Button variant="outline" size="sm" onClick={handleMarkPaid} disabled={pending}>
                Mark as Paid
              </Button>
            </>
          )}

          {invoice.display_status === 'paid' && (
            <div className="flex items-center gap-1.5 text-emerald-600 text-[13px] font-medium">
              <CheckCircle className="w-4 h-4" />
              Paid in Full
            </div>
          )}
        </div>
      </div>

      <div className="space-y-5">
        {/* Patient Info */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-3">Patient</h3>
          <p className="font-semibold text-slate-900">{invoice.patient_name}</p>
          {invoice.patient_email && (
            <p className="text-[13px] text-slate-500 mt-0.5">{invoice.patient_email}</p>
          )}
          {invoice.patient_phone && (
            <p className="text-[13px] text-slate-500 mt-0.5">{invoice.patient_phone}</p>
          )}
          {invoice.due_date && (
            <p className="text-[13px] text-slate-500 mt-2">
              Due: <span className="font-medium text-slate-700">{fmtDate(invoice.due_date)}</span>
            </p>
          )}
        </div>

        {/* Line Items */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Services</h3>
          </div>
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50/60 text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                <th className="text-left px-5 py-2">Description</th>
                <th className="text-center px-3 py-2">Qty</th>
                <th className="text-right px-3 py-2">Unit Price</th>
                <th className="text-right px-5 py-2">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.items.map((item) => (
                <tr key={item.id} className="text-[13px]">
                  <td className="px-5 py-3 text-slate-800">{item.description}</td>
                  <td className="px-3 py-3 text-center text-slate-500">{item.quantity}</td>
                  <td className="px-3 py-3 text-right text-slate-500">{fmt(item.unit_price)}</td>
                  <td className="px-5 py-3 text-right font-medium text-slate-900">{fmt(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="px-5 py-4 border-t border-slate-200 space-y-1.5 bg-slate-50/40">
            <div className="flex justify-between text-[13px] text-slate-500">
              <span>Subtotal</span>
              <span>{fmt(invoice.subtotal)}</span>
            </div>
            {invoice.discount > 0 && (
              <div className="flex justify-between text-[13px] text-slate-500">
                <span>Discount</span>
                <span className="text-red-500">-{fmt(invoice.discount)}</span>
              </div>
            )}
            {invoice.tax > 0 && (
              <div className="flex justify-between text-[13px] text-slate-500">
                <span>Tax</span>
                <span>{fmt(invoice.tax)}</span>
              </div>
            )}
            <div className="flex justify-between text-[15px] font-bold text-slate-900 pt-2 border-t border-slate-200 mt-2">
              <span>Total</span>
              <span>{fmt(invoice.total)}</span>
            </div>
            {invoice.paid_amount > 0 && (
              <>
                <div className="flex justify-between text-[13px] text-emerald-600">
                  <span>Paid</span>
                  <span>-{fmt(invoice.paid_amount)}</span>
                </div>
                <div className="flex justify-between text-[14px] font-semibold text-slate-900 pt-1">
                  <span>Balance Due</span>
                  <span className={balance <= 0 ? 'text-emerald-600' : 'text-red-600'}>
                    {balance <= 0 ? 'Paid' : fmt(balance)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Payment History */}
        {invoice.payments.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100">
              <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                Payment History
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {invoice.payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-[13px] font-medium text-slate-800">
                      {fmtMethod(p.method)}
                      {p.reference && (
                        <span className="text-slate-400 font-normal ml-2">#{p.reference}</span>
                      )}
                    </p>
                    <p className="text-[12px] text-slate-400 mt-0.5">{fmtDate(p.paid_at)}</p>
                    {p.notes && (
                      <p className="text-[12px] text-slate-400 mt-0.5">{p.notes}</p>
                    )}
                  </div>
                  <span className="font-semibold text-emerald-600">{fmt(p.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {invoice.notes && (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-2">Notes</h3>
            <p className="text-[13px] text-slate-700 whitespace-pre-wrap">{invoice.notes}</p>
          </div>
        )}
      </div>

      {/* Print Dialog */}
      <Dialog open={printOpen} onOpenChange={setPrintOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Print Invoice</DialogTitle>
          </DialogHeader>
          <InvoicePrint invoice={invoice} clinicName={clinicName} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
