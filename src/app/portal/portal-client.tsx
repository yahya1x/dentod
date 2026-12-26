'use client'

import { useState, useTransition } from 'react'
import { signOut } from 'next-auth/react'
import { CalendarPlus, LogOut, Clock, Stethoscope, X, CalendarClock } from 'lucide-react'
import { SlotPicker } from '@/components/scheduling/slot-picker'
import { getPublicAvailableSlots } from '@/app/booking/actions'
import { cancelPatientBooking, reschedulePatientBooking, type PatientBooking } from './actions'
import type { TimeSlot } from '@/lib/scheduling/availability-engine'

interface PortalClientProps {
  schema: string
  clinicName: string
  logoUrl: string
  primaryColor: string
  patientName: string
  bookings: PatientBooking[]
}

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  scheduled: { bg: '#fef3c7', text: '#b45309', label: 'Scheduled' },
  confirmed: { bg: '#dbeafe', text: '#1d4ed8', label: 'Confirmed' },
  completed: { bg: '#d1fae5', text: '#047857', label: 'Completed' },
  cancelled: { bg: '#f1f5f9', text: '#64748b', label: 'Cancelled' },
}

export function PortalClient({
  schema,
  clinicName,
  logoUrl,
  primaryColor,
  patientName,
  bookings,
}: PortalClientProps) {
  const [pending, startTransition] = useTransition()
  const [rescheduleFor, setRescheduleFor] = useState<PatientBooking | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const now = Date.now()
  const upcoming = bookings.filter(
    (b) => b.status !== 'cancelled' && b.status !== 'completed' && new Date(b.ends_at).getTime() >= now,
  )
  const past = bookings.filter((b) => !upcoming.includes(b))

  function handleCancel(id: string) {
    if (!confirm('Cancel this appointment? This cannot be undone.')) return
    setActionError(null)
    startTransition(async () => {
      try {
        await cancelPatientBooking(id)
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not cancel. Please try again.')
      }
    })
  }

  return (
    <div className="min-h-screen bg-slate-50/80">
      {/* Header */}
      <header className="bg-white border-b border-slate-200/60 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={clinicName} className="w-8 h-8 rounded-lg object-contain" />
          ) : (
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{ backgroundColor: primaryColor }}
            >
              {clinicName.charAt(0)}
            </div>
          )}
          <span className="text-base font-semibold text-slate-900">{clinicName}</span>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-slate-500 hidden sm:inline">Hi, {patientName.split(' ')[0]}</span>
            <button
              onClick={async () => {
                await signOut({ redirect: false })
                window.location.href = '/portal/login'
              }}
              className="text-sm font-medium px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-slate-900">My Appointments</h1>
            <p className="text-[13px] text-slate-400 mt-0.5">View, reschedule or cancel your bookings.</p>
          </div>
          <a
            href="/booking"
            className="text-sm font-semibold px-4 py-2 rounded-lg text-white transition-opacity hover:opacity-90 flex items-center gap-2"
            style={{ backgroundColor: primaryColor }}
          >
            <CalendarPlus className="w-4 h-4" />
            New booking
          </a>
        </div>

        {actionError && (
          <p className="mb-4 text-[13px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{actionError}</p>
        )}

        {/* Upcoming */}
        <section className="mb-8">
          <h2 className="text-[12px] font-semibold uppercase tracking-wide text-slate-400 mb-3">Upcoming</h2>
          {upcoming.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/60 p-8 text-center">
              <CalendarClock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-[13px] text-slate-400">No upcoming appointments.</p>
              <a href="/booking" className="text-[13px] font-semibold mt-1 inline-block" style={{ color: primaryColor }}>
                Book one now
              </a>
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.map((b) => (
                <BookingCard
                  key={b.id}
                  booking={b}
                  primaryColor={primaryColor}
                  pending={pending}
                  onCancel={() => handleCancel(b.id)}
                  onReschedule={() => { setActionError(null); setRescheduleFor(b) }}
                />
              ))}
            </div>
          )}
        </section>

        {/* Past */}
        {past.length > 0 && (
          <section>
            <h2 className="text-[12px] font-semibold uppercase tracking-wide text-slate-400 mb-3">Past & cancelled</h2>
            <div className="space-y-3">
              {past.map((b) => (
                <BookingCard key={b.id} booking={b} primaryColor={primaryColor} pending={pending} />
              ))}
            </div>
          </section>
        )}
      </main>

      {rescheduleFor && (
        <RescheduleDialog
          schema={schema}
          primaryColor={primaryColor}
          booking={rescheduleFor}
          onClose={() => setRescheduleFor(null)}
        />
      )}
    </div>
  )
}

function BookingCard({
  booking,
  primaryColor,
  pending,
  onCancel,
  onReschedule,
}: {
  booking: PatientBooking
  primaryColor: string
  pending: boolean
  onCancel?: () => void
  onReschedule?: () => void
}) {
  const start = new Date(booking.starts_at)
  const status = STATUS_STYLES[booking.status] ?? STATUS_STYLES.scheduled

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 p-5" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-slate-900">{booking.service_name ?? 'Appointment'}</p>
          {booking.doctor_name && (
            <p className="text-[13px] text-slate-500 mt-0.5 flex items-center gap-1.5">
              <Stethoscope className="w-3.5 h-3.5 text-slate-400" />
              {booking.doctor_name}
            </p>
          )}
          <p className="text-[13px] text-slate-600 mt-1.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {start.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            {' · '}
            {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
          {booking.notes && <p className="text-[12px] text-slate-400 mt-1">{booking.notes}</p>}
        </div>
        <span
          className="shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full"
          style={{ backgroundColor: status.bg, color: status.text }}
        >
          {status.label}
        </span>
      </div>

      {(onReschedule || onCancel) && (
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
          {onReschedule && (
            <button
              onClick={onReschedule}
              disabled={pending}
              className="text-[13px] font-medium px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Reschedule
            </button>
          )}
          {onCancel && (
            <button
              onClick={onCancel}
              disabled={pending}
              className="text-[13px] font-medium px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function RescheduleDialog({
  schema,
  primaryColor,
  booking,
  onClose,
}: {
  schema: string
  primaryColor: string
  booking: PatientBooking
  onClose: () => void
}) {
  const [pending, startTransition] = useTransition()
  const [date, setDate] = useState('')
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDateChange(val: string) {
    setDate(val)
    setSelectedSlot(null)
    setSlots([])
    if (!val) return
    setLoadingSlots(true)
    try {
      const result = await getPublicAvailableSlots(schema, booking.doctor_id, val, booking.duration_min ?? 30)
      setSlots(result)
    } catch {
      setSlots([])
    } finally {
      setLoadingSlots(false)
    }
  }

  function handleConfirm() {
    if (!date || !selectedSlot) return
    setError(null)
    startTransition(async () => {
      try {
        await reschedulePatientBooking(booking.id, date, selectedSlot)
        onClose()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not reschedule. Please try again.')
      }
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15,23,42,0.45)' }}
      onClick={onClose}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">Reschedule appointment</h3>
            <p className="text-[12px] text-slate-400">{booking.service_name ?? 'Appointment'}</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="space-y-2">
            <label className="text-[13px] font-semibold text-slate-700">New date</label>
            <input
              type="date"
              value={date}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => handleDateChange(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus-visible:border-slate-400"
            />
          </div>

          {date && (
            <div className="space-y-2">
              <label className="text-[13px] font-semibold text-slate-700">Available slots</label>
              {loadingSlots ? (
                <p className="text-[13px] text-slate-400">Loading slots...</p>
              ) : (
                <SlotPicker slots={slots} selectedSlot={selectedSlot} onSelect={setSelectedSlot} primaryColor={primaryColor} />
              )}
            </div>
          )}

          {error && <p className="text-[13px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100">
          <button
            onClick={onClose}
            disabled={pending}
            className="text-[13px] font-medium px-4 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={pending || !date || !selectedSlot}
            className="text-[13px] font-semibold px-4 py-2 rounded-lg text-white transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center gap-2"
            style={{ backgroundColor: primaryColor }}
          >
            {pending ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </>
            ) : (
              'Confirm new time'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
