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
import type { PostOpInstructionRow } from '@/app/(tenant)/patients/[id]/postop-actions'

interface PostOpPrintProps {
  instruction: PostOpInstructionRow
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

export function PostOpPrint({
  instruction,
  patientName,
  clinicName,
  open,
  onOpenChange,
}: PostOpPrintProps) {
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
          <title>Post-Op Instructions — ${patientName}</title>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1e293b; padding: 40px; max-width: 680px; margin: 0 auto; }
            .header { border-bottom: 2px solid #1e293b; padding-bottom: 16px; margin-bottom: 20px; }
            .clinic-name { font-size: 20px; font-weight: 700; }
            .doc-label { font-size: 13px; color: #64748b; margin-top: 4px; }
            .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; padding: 12px; background: #f8fafc; border-radius: 8px; }
            .meta-item label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #94a3b8; font-weight: 600; display: block; margin-bottom: 2px; }
            .meta-item p { font-size: 13px; font-weight: 600; }
            .section-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #94a3b8; font-weight: 600; margin-bottom: 8px; }
            .content { font-size: 14px; line-height: 1.7; white-space: pre-wrap; color: #334155; }
            .footer { margin-top: 48px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 11px; color: #94a3b8; text-align: center; }
          </style>
        </head>
        <body>${content}</body>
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
          <DialogTitle>Post-Op Instructions Preview</DialogTitle>
        </DialogHeader>

        {/* Print-ready content */}
        <div ref={printRef} className="border border-slate-200 rounded-xl p-6 bg-white text-slate-800">
          {/* Header */}
          <div className="border-b-2 border-slate-900 pb-4 mb-5">
            <p className="text-lg font-bold">{clinicName}</p>
            <p className="text-[12px] text-slate-500 mt-0.5">Post-Operative Instructions</p>
          </div>

          {/* Meta */}
          <div className="grid grid-cols-2 gap-3 mb-5 bg-slate-50 rounded-xl p-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Patient</p>
              <p className="text-[13px] font-semibold mt-0.5">{patientName}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Date Issued</p>
              <p className="text-[13px] font-semibold mt-0.5">{formatDate(instruction.created_at)}</p>
            </div>
            {instruction.template_title && (
              <div className="col-span-2">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Template</p>
                <p className="text-[13px] font-semibold mt-0.5">{instruction.template_title}</p>
              </div>
            )}
          </div>

          {/* Instructions content */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-2">Instructions</p>
            <p className="text-[13px] text-slate-700 whitespace-pre-wrap leading-relaxed">
              {instruction.content}
            </p>
          </div>

          {/* Footer */}
          <div className="mt-12 border-t border-slate-200 pt-3 text-center">
            <p className="text-[11px] text-slate-400">{clinicName}</p>
          </div>
        </div>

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
