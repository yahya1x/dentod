'use client'

import { useState, useTransition } from 'react'
import { CheckCircle2, Circle, Link2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import {
  completeSession,
  linkSessionToAppointment,
  updateSessionNotes,
} from '@/app/(tenant)/patients/[id]/treatment-actions'
import type { TreatmentSessionRow } from '@/app/(tenant)/patients/[id]/treatment-actions'
import type { AppointmentDetailRow } from '@/app/(tenant)/patients/[id]/actions'

interface TreatmentSessionListProps {
  planId: string
  sessions: TreatmentSessionRow[]
  appointments: AppointmentDetailRow[]
  onRefresh: () => void
  totalSessions: number
  completedSessions: number
}

function formatDate(ts: string | null) {
  if (!ts) return null
  return new Date(ts).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
}

function formatApptLabel(appt: AppointmentDetailRow): string {
  const d = new Date(appt.starts_at)
  const date = d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const svc = appt.service_name ? ` — ${appt.service_name}` : ''
  return `${date} ${time}${svc}`
}

export function TreatmentSessionList({
  sessions,
  appointments,
  onRefresh,
  totalSessions,
  completedSessions,
}: TreatmentSessionListProps) {
  const [pending, startTransition] = useTransition()
  const [editingNotes, setEditingNotes] = useState<string | null>(null)
  const [notesDraft, setNotesDraft] = useState('')

  const pct = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0

  function handleComplete(sessionId: string) {
    startTransition(async () => {
      await completeSession(sessionId)
      onRefresh()
    })
  }

  function handleLink(sessionId: string, appointmentId: string) {
    if (!appointmentId) return
    startTransition(async () => {
      await linkSessionToAppointment(sessionId, appointmentId)
      onRefresh()
    })
  }

  function startEditNotes(session: TreatmentSessionRow) {
    setEditingNotes(session.id)
    setNotesDraft(session.notes ?? '')
  }

  function handleSaveNotes(sessionId: string) {
    startTransition(async () => {
      await updateSessionNotes(sessionId, notesDraft)
      setEditingNotes(null)
      onRefresh()
    })
  }

  return (
    <div className="mt-3 space-y-3">
      {/* Progress bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>{completedSessions} of {totalSessions} sessions completed</span>
          <span className="font-semibold">{pct}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Sessions list */}
      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/60 bg-white overflow-hidden">
        {sessions.map((s) => (
          <div key={s.id} className="px-4 py-3">
            <div className="flex items-start gap-3">
              {/* Status icon */}
              <div className="mt-0.5 shrink-0">
                {s.status === 'completed' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" strokeWidth={2} />
                ) : (
                  <Circle className="w-4 h-4 text-slate-300" strokeWidth={2} />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-slate-800">
                    Session {s.session_number}
                    {s.status === 'completed' && s.completed_at && (
                      <span className="ml-2 text-[11px] font-normal text-emerald-600">
                        Completed {formatDate(s.completed_at)}
                      </span>
                    )}
                  </p>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Link to appointment */}
                    {!s.appointment_id && appointments.length > 0 && (
                      <Select
                        onValueChange={(v: string | null) => v && handleLink(s.id, v)}
                        disabled={pending}
                      >
                        <SelectTrigger className="h-6 text-[11px] border-slate-200 gap-1 pr-1.5">
                          <Link2 className="w-3 h-3" />
                          <span>Link appt</span>
                        </SelectTrigger>
                        <SelectContent>
                          {appointments.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              {formatApptLabel(a)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}

                    {/* Complete button */}
                    {s.status === 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2"
                        disabled={pending}
                        onClick={() => handleComplete(s.id)}
                      >
                        Complete
                      </Button>
                    )}
                  </div>
                </div>

                {/* Linked appointment */}
                {s.appointment_date && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Linked: {formatDate(s.appointment_date)}
                  </p>
                )}

                {/* Notes */}
                {editingNotes === s.id ? (
                  <div className="mt-2 space-y-1.5">
                    <Textarea
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder="Session notes..."
                      rows={2}
                      className="text-[12px]"
                    />
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        className="h-6 text-[11px] px-2"
                        disabled={pending}
                        onClick={() => handleSaveNotes(s.id)}
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2"
                        onClick={() => setEditingNotes(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="mt-1 text-left"
                    onClick={() => startEditNotes(s)}
                  >
                    {s.notes ? (
                      <p className="text-[12px] text-slate-500 hover:text-slate-700 transition-colors">
                        {s.notes}
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-300 hover:text-slate-400 transition-colors">
                        Add notes...
                      </p>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {sessions.length === 0 && (
          <div className="px-4 py-6 text-center text-[13px] text-slate-400">
            No sessions yet.
          </div>
        )}
      </div>
    </div>
  )
}
