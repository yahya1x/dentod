'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { toast } from 'sonner'
import type { AppointmentRow } from '@/app/(tenant)/appointments/actions'

const STATUS_BADGE: Record<string, string> = {
  scheduled:
    'bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100',
  confirmed: 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100',
  completed:
    'bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
  cancelled:
    'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-100',
}

interface AppointmentModalProps {
  appointment: AppointmentRow | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onStatusChange: (id: string, status: string) => Promise<void>
  userRole: string
  isMultiDoctor: boolean
}

export function AppointmentModal({
  appointment,
  open,
  onOpenChange,
  onStatusChange,
  userRole: _userRole,
  isMultiDoctor,
}: AppointmentModalProps) {
  const [cancelOpen, setCancelOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  if (!appointment) return null

  function changeStatus(status: string) {
    startTransition(async () => {
      try {
        await onStatusChange(appointment!.id, status)
        toast.success(`Appointment ${status}`)
        if (status === 'cancelled') setCancelOpen(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update status')
      }
    })
  }

  const startsAt = new Date(appointment.starts_at)
  const endsAt = new Date(appointment.ends_at)

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Appointment Details</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {/* Status badge */}
            <div className="flex items-center justify-between">
              <Badge
                className={STATUS_BADGE[appointment.status] ?? STATUS_BADGE.scheduled}
                variant="outline"
              >
                {appointment.status.charAt(0).toUpperCase() +
                  appointment.status.slice(1)}
              </Badge>
            </div>

            <Separator />

            {/* Info */}
            <div className="space-y-2.5 text-[14px]">
              <Row label="Patient">
                <Link
                  href={`/patients/${appointment.patient_id}`}
                  className="font-medium text-indigo-600 hover:underline"
                >
                  {appointment.patient_name}
                </Link>
              </Row>

              <Row label="Service">
                <span className="font-medium text-slate-800">
                  {appointment.service_name ?? '—'}
                  {appointment.duration_min
                    ? ` (${appointment.duration_min} min)`
                    : ''}
                </span>
              </Row>

              {isMultiDoctor && (
                <Row label="Doctor">
                  <span className="text-slate-700">
                    {appointment.doctor_name ?? '—'}
                  </span>
                </Row>
              )}

              <Row label="Date">
                <span className="text-slate-700">
                  {startsAt.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </Row>

              <Row label="Time">
                <span className="text-slate-700">
                  {startsAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {endsAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </Row>

              {appointment.notes && (
                <Row label="Notes">
                  <span className="text-slate-600 whitespace-pre-wrap">
                    {appointment.notes}
                  </span>
                </Row>
              )}
            </div>

            <Separator />

            {/* Actions */}
            <div className="flex flex-wrap gap-2">
              {appointment.status === 'scheduled' && (
                <>
                  <Button
                    size="sm"
                    onClick={() => changeStatus('confirmed')}
                    disabled={pending}
                  >
                    Confirm
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive border-destructive/40 hover:bg-destructive/5"
                    onClick={() => setCancelOpen(true)}
                    disabled={pending}
                  >
                    Cancel
                  </Button>
                </>
              )}

              {appointment.status === 'confirmed' && (
                <>
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => changeStatus('completed')}
                    disabled={pending}
                  >
                    Complete
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive border-destructive/40 hover:bg-destructive/5"
                    onClick={() => setCancelOpen(true)}
                    disabled={pending}
                  >
                    Cancel
                  </Button>
                </>
              )}

              {appointment.status === 'completed' && (
                <Button
                  size="sm"
                  variant="outline"
                  render={
                    <Link href={`/appointments/${appointment.id}/notes/new`} />
                  }
                >
                  Add Clinical Note
                </Button>
              )}

              {appointment.status === 'cancelled' && (
                <p className="text-[13px] text-slate-400 italic">
                  This appointment was cancelled.
                </p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel appointment?"
        description="This will mark the appointment as cancelled. This action cannot be easily undone."
        confirmText="Yes, cancel it"
        variant="destructive"
        loading={pending}
        onConfirm={() => changeStatus('cancelled')}
      />
    </>
  )
}

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex gap-2">
      <span className="w-20 flex-shrink-0 text-slate-400">{label}</span>
      <span className="flex-1">{children}</span>
    </div>
  )
}
