'use client'

import { useRef } from 'react'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { PrescriptionRow } from '@/app/(tenant)/patients/[id]/prescription-actions'

interface PrescriptionPrintProps {
  prescription: PrescriptionRow
  patientName: string
  clinicName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

function formatDate(ts: string) {
  return new Date(ts).toLocaleDateString([], {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function PrescriptionPrint({
  prescription,
  patientName,
  clinicName,
  open,
  onOpenChange,
}: PrescriptionPrintProps) {
  const printRef = useRef<HTMLDivElement>(null)

  function handlePrint() {
    if (!printRef.current) return
    const content = printRef.current.innerHTML
    const win = window.open('', '_blank', 'width=800,height=600')
    if (!win) return
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Prescription — ${patientName}</title>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1e293b; padding: 40px; }
            .header { border-bottom: 2px solid #1e293b; padding-bottom: 16px; margin-bottom: 20px; }
            .clinic-name { font-size: 20px; font-weight: 700; }
            .rx-label { font-size: 13px; color: #64748b; margin-top: 4px; }
            .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
            .meta-item label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #94a3b8; font-weight: 600; display: block; margin-bottom: 2px; }
            .meta-item p { font-size: 13px; font-weight: 600; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; font-weight: 600; text-align: left; padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
            td { font-size: 13px; padding: 8px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
            tr:last-child td { border-bottom: none; }
            .notes-section { font-size: 12px; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 12px; margin-bottom: 24px; }
            .signature { margin-top: 40px; border-top: 1px solid #1e293b; padding-top: 8px; width: 240px; text-align: center; font-size: 12px; color: #64748b; }
          </style>
        </head>
        <body>
          ${content}
        </body>
      </html>
    `)
    win.document.close()
    win.focus()
    setTimeout(() => {
      win.print()
      win.close()
    }, 300)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Prescription Preview</DialogTitle>
        </DialogHeader>

        {/* Print-ready content */}
        <div ref={printRef} className="border border-slate-200 rounded-xl p-6 bg-white text-slate-800">
          {/* Header */}
          <div className="border-b-2 border-slate-900 pb-4 mb-5">
            <p className="text-lg font-bold">{clinicName}</p>
            <p className="text-[12px] text-slate-500 mt-0.5">Prescription</p>
          </div>

          {/* Meta */}
          <div className="grid grid-cols-2 gap-3 mb-5 class='meta'">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Patient</p>
              <p className="text-[13px] font-semibold mt-0.5">{patientName}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Date</p>
              <p className="text-[13px] font-semibold mt-0.5">{formatDate(prescription.issued_at)}</p>
            </div>
            {prescription.doctor_name && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Prescribing Doctor</p>
                <p className="text-[13px] font-semibold mt-0.5">Dr. {prescription.doctor_name}</p>
              </div>
            )}
          </div>

          {/* Medications table */}
          <table className="w-full text-left border-collapse mb-5">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 pb-2 pr-3">Drug</th>
                <th className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 pb-2 pr-3">Dosage</th>
                <th className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 pb-2 pr-3">Frequency</th>
                <th className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 pb-2 pr-3">Duration</th>
                <th className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 pb-2">Notes</th>
              </tr>
            </thead>
            <tbody>
              {prescription.medications.map((med, i) => (
                <tr key={i} className="border-b border-slate-100 last:border-0">
                  <td className="py-2 pr-3 text-[13px] font-medium">{med.drug}</td>
                  <td className="py-2 pr-3 text-[13px] text-slate-600">{med.dosage || '—'}</td>
                  <td className="py-2 pr-3 text-[13px] text-slate-600">{med.frequency || '—'}</td>
                  <td className="py-2 pr-3 text-[13px] text-slate-600">{med.duration || '—'}</td>
                  <td className="py-2 text-[12px] text-slate-500">{med.notes || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* General notes */}
          {prescription.notes && (
            <div className="border-t border-slate-200 pt-3 mb-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1">Instructions</p>
              <p className="text-[12px] text-slate-600 whitespace-pre-wrap">{prescription.notes}</p>
            </div>
          )}

          {/* Signature line */}
          <div className="mt-10 border-t border-slate-900 pt-2 w-56 text-center">
            <p className="text-[11px] text-slate-500">
              {prescription.doctor_name ? `Dr. ${prescription.doctor_name}` : 'Doctor Signature'}
            </p>
          </div>
        </div>

        {/* Print button */}
        <div className="flex justify-end gap-2 pt-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button size="sm" onClick={handlePrint}>
            <Printer className="w-3.5 h-3.5" />
            Print
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
