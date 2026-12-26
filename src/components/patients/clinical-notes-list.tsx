'use client'

import { Stethoscope } from 'lucide-react'
import { EmptyState } from '@/components/empty-state'
import type { ClinicalNoteRow } from '@/app/(tenant)/patients/[id]/actions'

interface ClinicalNotesListProps {
  notes: ClinicalNoteRow[]
  primaryColor?: string
}

function formatDate(ts: string) {
  return new Date(ts).toLocaleDateString([], {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatTime(ts: string) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function SoapSection({ label, value }: { label: string; value: string | null }) {
  if (!value) return null
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-1">
        {label}
      </p>
      <p className="text-[13px] text-slate-700 whitespace-pre-wrap leading-relaxed">{value}</p>
    </div>
  )
}

export function ClinicalNotesList({ notes, primaryColor = '#6366f1' }: ClinicalNotesListProps) {
  if (notes.length === 0) {
    return (
      <EmptyState
        icon={Stethoscope}
        title="No clinical notes yet"
        description="Notes will appear here after appointments."
      />
    )
  }

  return (
    <div className="space-y-4">
      {notes.map((note) => (
        <div
          key={note.id}
          className="bg-white rounded-2xl border border-slate-200/60 p-5 border-l-4"
          style={{
            borderLeftColor: primaryColor,
            boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)',
          }}
        >
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-[13px] font-semibold text-slate-800">
                Appointment:{' '}
                <span className="text-slate-500 font-normal">
                  {formatDate(note.appointment_date)} at {formatTime(note.appointment_date)}
                </span>
              </p>
              {note.doctor_name && (
                <p className="text-[12px] text-slate-400 mt-0.5">
                  Dr. {note.doctor_name}
                </p>
              )}
            </div>
            <p className="text-[11px] text-slate-400 shrink-0 ml-4">
              {formatDate(note.created_at)}
            </p>
          </div>

          {/* SOAP body */}
          <div className="space-y-3">
            <SoapSection label="Subjective" value={note.subjective} />
            <SoapSection label="Objective" value={note.objective} />
            <SoapSection label="Assessment" value={note.assessment} />
            <SoapSection label="Plan" value={note.plan} />
          </div>

          {/* Empty note fallback */}
          {!note.subjective && !note.objective && !note.assessment && !note.plan && (
            <p className="text-[13px] text-slate-400 italic">No content recorded.</p>
          )}
        </div>
      ))}
    </div>
  )
}
