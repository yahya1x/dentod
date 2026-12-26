'use client'

import { useState, useTransition } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { createPrescription } from '@/app/(tenant)/patients/[id]/prescription-actions'
import type { MedicationItem } from '@/app/(tenant)/patients/[id]/prescription-actions'
import type { AppointmentDetailRow } from '@/app/(tenant)/patients/[id]/actions'

interface PrescriptionFormProps {
  patientId: string
  appointments: AppointmentDetailRow[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: () => void
}

function emptyMed(): MedicationItem {
  return { drug: '', dosage: '', frequency: '', duration: '', notes: '' }
}

function formatApptLabel(appt: AppointmentDetailRow): string {
  const d = new Date(appt.starts_at)
  const date = d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const svc = appt.service_name ? ` — ${appt.service_name}` : ''
  return `${date} ${time}${svc}`
}

export function PrescriptionForm({
  patientId,
  appointments,
  open,
  onOpenChange,
  onSave,
}: PrescriptionFormProps) {
  const [pending, startTransition] = useTransition()
  const [appointmentId, setAppointmentId] = useState('')
  const [medications, setMedications] = useState<MedicationItem[]>([emptyMed()])
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setAppointmentId('')
    setMedications([emptyMed()])
    setNotes('')
    setError(null)
  }

  function handleOpenChange(val: boolean) {
    if (!val) reset()
    onOpenChange(val)
  }

  function updateMed(index: number, field: keyof MedicationItem, value: string) {
    setMedications((prev) => prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)))
  }

  function addMed() {
    setMedications((prev) => [...prev, emptyMed()])
  }

  function removeMed(index: number) {
    setMedications((prev) => prev.filter((_, i) => i !== index))
  }

  function handleSave() {
    const validMeds = medications.filter((m) => m.drug.trim())
    if (validMeds.length === 0) {
      setError('Add at least one medication with a drug name.')
      return
    }
    setError(null)

    startTransition(async () => {
      try {
        await createPrescription(
          patientId,
          appointmentId || null,
          validMeds,
          notes || null
        )
        reset()
        onOpenChange(false)
        onSave()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save prescription.')
      }
    })
  }

  const apptLabel = appointments.find((a) => a.id === appointmentId)
    ? formatApptLabel(appointments.find((a) => a.id === appointmentId)!)
    : undefined

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Prescription</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Appointment (optional) */}
          {appointments.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-[13px] font-semibold">Linked Appointment (optional)</Label>
              <Select value={appointmentId} onValueChange={(v) => v && setAppointmentId(v)}>
                <SelectTrigger className="w-full">
                  <span className={apptLabel ? 'text-foreground' : 'text-muted-foreground'}>
                    {apptLabel ?? 'Select appointment...'}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {appointments.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {formatApptLabel(a)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Medications */}
          <div className="space-y-2">
            <Label className="text-[13px] font-semibold">Medications</Label>

            <div className="space-y-3">
              {medications.map((med, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-200 p-3 space-y-2 bg-slate-50/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                      Medication {i + 1}
                    </span>
                    {medications.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMed(i)}
                        className="text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="col-span-2 space-y-1">
                      <Label className="text-[11px] text-slate-500">Drug Name *</Label>
                      <Input
                        placeholder="e.g. Amoxicillin"
                        value={med.drug}
                        onChange={(e) => updateMed(i, 'drug', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-slate-500">Dosage</Label>
                      <Input
                        placeholder="e.g. 500mg"
                        value={med.dosage}
                        onChange={(e) => updateMed(i, 'dosage', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-slate-500">Frequency</Label>
                      <Input
                        placeholder="e.g. 3x daily"
                        value={med.frequency}
                        onChange={(e) => updateMed(i, 'frequency', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-slate-500">Duration</Label>
                      <Input
                        placeholder="e.g. 7 days"
                        value={med.duration}
                        onChange={(e) => updateMed(i, 'duration', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-slate-500">Notes (optional)</Label>
                      <Input
                        placeholder="e.g. Take with food"
                        value={med.notes ?? ''}
                        onChange={(e) => updateMed(i, 'notes', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addMed}
              className="w-full mt-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Medication
            </Button>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="rx-notes" className="text-[13px] font-semibold">
              Notes
            </Label>
            <Textarea
              id="rx-notes"
              placeholder="General instructions, precautions..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          {error && (
            <p className="text-[13px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={pending}>
              {pending ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Saving...
                </span>
              ) : (
                'Save Prescription'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
