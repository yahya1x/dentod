'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, ChevronDown, ChevronUp, Printer, Trash2, Pill } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/empty-state'
import { PrescriptionForm } from './prescription-form'
import { PrescriptionPrint } from './prescription-print'
import { deletePrescription } from '@/app/(tenant)/patients/[id]/prescription-actions'
import type { PrescriptionRow } from '@/app/(tenant)/patients/[id]/prescription-actions'
import type { AppointmentDetailRow } from '@/app/(tenant)/patients/[id]/actions'

interface PrescriptionsTabProps {
  patientId: string
  patientName: string
  clinicName: string
  prescriptions: PrescriptionRow[]
  appointments: AppointmentDetailRow[]
  isDoctor: boolean
}

function formatDate(ts: string) {
  return new Date(ts).toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function PrescriptionCard({
  prescription,
  patientName,
  clinicName,
  isDoctor,
  onRefresh,
}: {
  prescription: PrescriptionRow
  patientName: string
  clinicName: string
  isDoctor: boolean
  onRefresh: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [printOpen, setPrintOpen] = useState(false)
  const [, startTransition] = useTransition()

  const previewMeds = prescription.medications.slice(0, 3)
  const extraCount = prescription.medications.length - 3

  function handleDelete() {
    if (!confirm('Delete this prescription?')) return
    startTransition(async () => {
      await deletePrescription(prescription.id)
      onRefresh()
    })
  }

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden"
      style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
    >
      {/* Card header */}
      <div className="px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-[14px] font-semibold text-slate-900">
                {formatDate(prescription.issued_at)}
              </p>
              {prescription.doctor_name && (
                <span className="text-[12px] text-slate-400">· Dr. {prescription.doctor_name}</span>
              )}
            </div>

            {/* Med preview */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {previewMeds.map((med, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 text-[11px] font-medium bg-slate-100 text-slate-600 rounded-full px-2.5 py-0.5"
                >
                  {med.drug}
                  {med.dosage && <span className="text-slate-400">{med.dosage}</span>}
                </span>
              ))}
              {extraCount > 0 && (
                <span className="text-[11px] text-slate-400">+{extraCount} more</span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={() => setPrintOpen(true)}
              title="Print"
            >
              <Printer className="w-3.5 h-3.5" />
            </Button>
            {isDoctor && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 text-slate-400 hover:text-red-500"
                onClick={handleDelete}
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Expanded full medication list */}
      {expanded && (
        <div className="px-5 pb-5 border-t border-slate-100">
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 px-3 py-2">Drug</th>
                  <th className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 px-3 py-2">Dosage</th>
                  <th className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 px-3 py-2">Frequency</th>
                  <th className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 px-3 py-2">Duration</th>
                  <th className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 px-3 py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                {prescription.medications.map((med, i) => (
                  <tr key={i} className="border-b border-slate-50 last:border-0">
                    <td className="px-3 py-2 text-[13px] font-medium text-slate-800">{med.drug}</td>
                    <td className="px-3 py-2 text-[12px] text-slate-600">{med.dosage || '—'}</td>
                    <td className="px-3 py-2 text-[12px] text-slate-600">{med.frequency || '—'}</td>
                    <td className="px-3 py-2 text-[12px] text-slate-600">{med.duration || '—'}</td>
                    <td className="px-3 py-2 text-[11px] text-slate-400">{med.notes || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {prescription.notes && (
            <div className="mt-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1">Instructions</p>
              <p className="text-[12px] text-slate-600 whitespace-pre-wrap">{prescription.notes}</p>
            </div>
          )}
        </div>
      )}

      {/* Print dialog */}
      <PrescriptionPrint
        prescription={prescription}
        patientName={patientName}
        clinicName={clinicName}
        open={printOpen}
        onOpenChange={setPrintOpen}
      />
    </div>
  )
}

export function PrescriptionsTab({
  patientId,
  patientName,
  clinicName,
  prescriptions,
  appointments,
  isDoctor,
}: PrescriptionsTabProps) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)

  function handleRefresh() {
    router.refresh()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-[13px] text-slate-500">
          {prescriptions.length} prescription{prescriptions.length !== 1 ? 's' : ''}
        </p>
        {isDoctor && (
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            New Prescription
          </Button>
        )}
      </div>

      {prescriptions.length === 0 ? (
        <EmptyState
          icon={Pill}
          title="No prescriptions yet"
          description="Prescriptions issued for this patient will appear here."
          action={
            isDoctor ? (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                New Prescription
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {prescriptions.map((rx) => (
            <PrescriptionCard
              key={rx.id}
              prescription={rx}
              patientName={patientName}
              clinicName={clinicName}
              isDoctor={isDoctor}
              onRefresh={handleRefresh}
            />
          ))}
        </div>
      )}

      {isDoctor && (
        <PrescriptionForm
          patientId={patientId}
          appointments={appointments}
          open={createOpen}
          onOpenChange={setCreateOpen}
          onSave={handleRefresh}
        />
      )}
    </div>
  )
}
