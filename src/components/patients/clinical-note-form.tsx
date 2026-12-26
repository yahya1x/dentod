'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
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
  SelectValue,
} from '@/components/ui/select'
import { createClinicalNote } from '@/app/(tenant)/patients/[id]/notes-actions'
import type { AppointmentDetailRow } from '@/app/(tenant)/patients/[id]/actions'

interface ClinicalNoteFormProps {
  patientId: string
  schema: string
  doctorId: string
  appointments: AppointmentDetailRow[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: () => void
}

function formatApptLabel(appt: AppointmentDetailRow): string {
  const d = new Date(appt.starts_at)
  const date = d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const svc = appt.service_name ? ` — ${appt.service_name}` : ''
  return `${date} ${time}${svc}`
}

export function ClinicalNoteForm({
  schema,
  doctorId,
  appointments,
  open,
  onOpenChange,
  onSave,
}: ClinicalNoteFormProps) {
  const [pending, startTransition] = useTransition()

  const [appointmentId, setAppointmentId] = useState('')
  const [subjective, setSubjective] = useState('')
  const [objective, setObjective] = useState('')
  const [assessment, setAssessment] = useState('')
  const [plan, setPlan] = useState('')
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setAppointmentId('')
    setSubjective('')
    setObjective('')
    setAssessment('')
    setPlan('')
    setError(null)
  }

  function handleOpenChange(val: boolean) {
    if (!val) reset()
    onOpenChange(val)
  }

  function handleSave() {
    if (!appointmentId) {
      setError('Please select an appointment.')
      return
    }
    setError(null)

    startTransition(async () => {
      try {
        await createClinicalNote(schema, {
          appointmentId,
          doctorId,
          subjective,
          objective,
          assessment,
          plan,
        })
        reset()
        onOpenChange(false)
        onSave()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save note.')
      }
    })
  }

  // Only show appointments that are completed (can have notes) — show all if none are completed
  const eligible = appointments.filter((a) =>
    a.status === 'completed' || a.status === 'confirmed',
  )
  const apptList = eligible.length > 0 ? eligible : appointments

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Clinical Note</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Appointment selector */}
          <div className="space-y-2">
            <Label className="text-[13px] font-semibold">
              Appointment <span className="text-red-400">*</span>
            </Label>
            <Select value={appointmentId} onValueChange={(v) => v && setAppointmentId(v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select an appointment..." />
              </SelectTrigger>
              <SelectContent>
                {apptList.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {formatApptLabel(a)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* SOAP fields */}
          <div className="space-y-2">
            <Label htmlFor="cn-subjective" className="text-[13px] font-semibold">
              Subjective
            </Label>
            <p className="text-[11px] text-slate-400 -mt-1">Patient&apos;s reported symptoms</p>
            <Textarea
              id="cn-subjective"
              placeholder="What the patient reports..."
              value={subjective}
              onChange={(e) => setSubjective(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cn-objective" className="text-[13px] font-semibold">
              Objective
            </Label>
            <p className="text-[11px] text-slate-400 -mt-1">Clinical findings &amp; observations</p>
            <Textarea
              id="cn-objective"
              placeholder="Examination findings, measurements, test results..."
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cn-assessment" className="text-[13px] font-semibold">
              Assessment
            </Label>
            <p className="text-[11px] text-slate-400 -mt-1">Diagnosis / assessment</p>
            <Textarea
              id="cn-assessment"
              placeholder="Your clinical assessment..."
              value={assessment}
              onChange={(e) => setAssessment(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cn-plan" className="text-[13px] font-semibold">
              Plan
            </Label>
            <p className="text-[11px] text-slate-400 -mt-1">Treatment plan / next steps</p>
            <Textarea
              id="cn-plan"
              placeholder="Recommended treatment, follow-up..."
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              rows={3}
            />
          </div>

          {error && (
            <p className="text-[13px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={pending || !appointmentId}>
              {pending ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Saving...
                </span>
              ) : (
                'Save Note'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
