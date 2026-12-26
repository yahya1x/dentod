'use client'

import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Printer } from 'lucide-react'
import type { InvoiceDetailRow } from '@/app/(tenant)/billing/actions'

interface InvoicePrintProps {
  invoice: InvoiceDetailRow
  clinicName: string
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' })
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

export function InvoicePrint({ invoice, clinicName }: InvoicePrintProps) {
  const printRef = useRef<HTMLDivElement>(null)

  function handlePrint() {
    const content = printRef.current
    if (!content) return

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${invoice.invoice_number}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 13px; color: #1e293b; padding: 40px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; padding-bottom: 20px; border-bottom: 2px solid #e2e8f0; }
    .clinic-name { font-size: 22px; font-weight: 700; color: #0f172a; }
    .invoice-meta { text-align: right; }
    .invoice-number { font-size: 18px; font-weight: 700; font-family: monospace; color: #0f172a; }
    .section { margin-bottom: 24px; }
    .section-title { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; color: #94a3b8; margin-bottom: 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    th { text-align: left; padding: 8px 12px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; }
    th.right, td.right { text-align: right; }
    th.center, td.center { text-align: center; }
    td { padding: 10px 12px; border: 1px solid #e2e8f0; }
    .totals-table { width: 260px; margin-left: auto; }
    .totals-table td { border: none; padding: 4px 0; }
    .totals-table .total-row td { font-size: 15px; font-weight: 700; border-top: 2px solid #e2e8f0; padding-top: 8px; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 20px; font-size: 11px; font-weight: 600; }
    .badge-paid { background: #dcfce7; color: #16a34a; }
    .badge-sent { background: #dbeafe; color: #2563eb; }
    .badge-draft { background: #f1f5f9; color: #64748b; }
    .badge-partial { background: #fef3c7; color: #d97706; }
    .badge-overdue { background: #fee2e2; color: #dc2626; }
    .meta-row { display: flex; gap: 8px; color: #64748b; margin-bottom: 4px; }
    .meta-label { font-weight: 600; min-width: 70px; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="clinic-name">${clinicName}</div>
      <div style="color:#64748b;margin-top:4px;">Invoice</div>
    </div>
    <div class="invoice-meta">
      <div class="invoice-number">${invoice.invoice_number}</div>
      <div style="margin-top:6px;color:#64748b;">
        <div class="meta-row"><span class="meta-label">Date:</span>${fmtDate(invoice.issued_at)}</div>
        ${invoice.due_date ? `<div class="meta-row"><span class="meta-label">Due:</span>${fmtDate(invoice.due_date)}</div>` : ''}
        <div style="margin-top:6px;">
          <span class="badge badge-${invoice.display_status === 'partially_paid' ? 'partial' : invoice.display_status}">
            ${invoice.display_status.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}
          </span>
        </div>
      </div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Bill To</div>
    <div style="font-weight:600;font-size:15px;">${invoice.patient_name}</div>
    ${invoice.patient_email ? `<div style="color:#64748b;">${invoice.patient_email}</div>` : ''}
    ${invoice.patient_phone ? `<div style="color:#64748b;">${invoice.patient_phone}</div>` : ''}
  </div>

  <div class="section">
    <div class="section-title">Services</div>
    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="center" style="width:60px;">Qty</th>
          <th class="right" style="width:100px;">Unit Price</th>
          <th class="right" style="width:100px;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${invoice.items.map((item) => `
          <tr>
            <td>${item.description}</td>
            <td class="center">${item.quantity}</td>
            <td class="right">${fmt(item.unit_price)}</td>
            <td class="right">${fmt(item.total)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <table class="totals-table">
      <tr><td>Subtotal</td><td class="right">${fmt(invoice.subtotal)}</td></tr>
      ${invoice.discount > 0 ? `<tr><td>Discount</td><td class="right" style="color:#dc2626;">-${fmt(invoice.discount)}</td></tr>` : ''}
      ${invoice.tax > 0 ? `<tr><td>Tax</td><td class="right">${fmt(invoice.tax)}</td></tr>` : ''}
      <tr class="total-row"><td>Total</td><td class="right">${fmt(invoice.total)}</td></tr>
      ${invoice.paid_amount > 0 ? `<tr><td style="color:#16a34a;">Paid</td><td class="right" style="color:#16a34a;">-${fmt(invoice.paid_amount)}</td></tr>` : ''}
      ${invoice.paid_amount > 0 ? `<tr class="total-row"><td>Balance Due</td><td class="right">${invoice.paid_amount >= invoice.total ? 'Paid' : fmt(invoice.total - invoice.paid_amount)}</td></tr>` : ''}
    </table>
  </div>

  ${invoice.payments.length > 0 ? `
  <div class="section">
    <div class="section-title">Payment History</div>
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Method</th>
          <th>Reference</th>
          <th class="right">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${invoice.payments.map((p) => `
          <tr>
            <td>${fmtDate(p.paid_at)}</td>
            <td>${fmtMethod(p.method)}</td>
            <td>${p.reference ?? '—'}</td>
            <td class="right" style="color:#16a34a;">${fmt(p.amount)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}

  ${invoice.notes ? `
  <div class="section">
    <div class="section-title">Notes</div>
    <p style="color:#64748b;">${invoice.notes}</p>
  </div>
  ` : ''}
</body>
</html>`

    const win = window.open('', '_blank', 'width=800,height=900')
    if (!win) return
    win.document.write(html)
    win.document.close()
    win.onload = () => win.print()
  }

  const balance = invoice.total - invoice.paid_amount

  return (
    <div>
      {/* Preview */}
      <div ref={printRef} className="bg-white p-6 rounded-lg border border-slate-200 text-[13px] space-y-4">
        {/* Header */}
        <div className="flex justify-between items-start pb-4 border-b-2 border-slate-200">
          <div>
            <p className="text-lg font-bold text-slate-900">{clinicName}</p>
            <p className="text-slate-400 text-[12px]">Invoice</p>
          </div>
          <div className="text-right">
            <p className="font-mono font-bold text-slate-900 text-base">{invoice.invoice_number}</p>
            <p className="text-slate-500 text-[12px] mt-1">{fmtDate(invoice.issued_at)}</p>
            {invoice.due_date && (
              <p className="text-slate-500 text-[12px]">Due: {fmtDate(invoice.due_date)}</p>
            )}
          </div>
        </div>

        {/* Patient */}
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">Bill To</p>
          <p className="font-semibold text-slate-900">{invoice.patient_name}</p>
          {invoice.patient_email && <p className="text-slate-500">{invoice.patient_email}</p>}
          {invoice.patient_phone && <p className="text-slate-500">{invoice.patient_phone}</p>}
        </div>

        {/* Items */}
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-50 text-[10px] font-semibold uppercase text-slate-400">
              <th className="text-left p-2 border border-slate-200">Description</th>
              <th className="text-center p-2 border border-slate-200 w-12">Qty</th>
              <th className="text-right p-2 border border-slate-200 w-24">Unit</th>
              <th className="text-right p-2 border border-slate-200 w-24">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item) => (
              <tr key={item.id} className="border-b border-slate-100">
                <td className="p-2 border border-slate-200">{item.description}</td>
                <td className="p-2 border border-slate-200 text-center">{item.quantity}</td>
                <td className="p-2 border border-slate-200 text-right">{fmt(item.unit_price)}</td>
                <td className="p-2 border border-slate-200 text-right font-medium">{fmt(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-56 space-y-1">
            <div className="flex justify-between text-[12px] text-slate-500">
              <span>Subtotal</span><span>{fmt(invoice.subtotal)}</span>
            </div>
            {invoice.discount > 0 && (
              <div className="flex justify-between text-[12px] text-slate-500">
                <span>Discount</span><span className="text-red-500">-{fmt(invoice.discount)}</span>
              </div>
            )}
            {invoice.tax > 0 && (
              <div className="flex justify-between text-[12px] text-slate-500">
                <span>Tax</span><span>{fmt(invoice.tax)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1 mt-1">
              <span>Total</span><span>{fmt(invoice.total)}</span>
            </div>
            {invoice.paid_amount > 0 && (
              <>
                <div className="flex justify-between text-[12px] text-emerald-600">
                  <span>Paid</span><span>-{fmt(invoice.paid_amount)}</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-900 border-t border-slate-200 pt-1">
                  <span>Balance</span>
                  <span>{balance <= 0 ? 'Paid' : fmt(balance)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end mt-4">
        <Button onClick={handlePrint}>
          <Printer className="w-4 h-4 mr-1" />
          Print / Save PDF
        </Button>
      </div>
    </div>
  )
}
