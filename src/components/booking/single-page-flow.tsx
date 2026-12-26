'use client'

import { useState, useTransition, useEffect } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SlotPicker } from '@/components/scheduling/slot-picker'
import { PatientSignupModal } from '@/components/booking/patient-signup-modal'
import {
  getPublicAvailableSlots,
  createPublicAppointment,
  type PublicDoctor,
  type PublicService,
  type BookingPatient,
} from '@/app/booking/actions'
import type { TimeSlot } from '@/lib/scheduling/availability-engine'

interface SinglePageFlowProps {
  doctors: PublicDoctor[]
  services: PublicService[]
  clinicName: string
  primaryColor: string
  logoUrl: string
  schema: string
  patient: BookingPatient | null
}

export function SinglePageFlow({
  doctors,
  services,
  primaryColor,
  schema,
  patient,
}: SinglePageFlowProps) {
  const [pending, startTransition] = useTransition()

  const [account, setAccount] = useState(patient)

  const [serviceId, setServiceId] = useState('')
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate] = useState('')
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [loadingSlots, setLoadingSlots] = useState(false)

  const [patientName, setPatientName] = useState(patient?.name ?? '')
  const [patientEmail, setPatientEmail] = useState(patient?.email ?? '')
  const [patientPhone, setPatientPhone] = useState(patient?.phone ?? '')
  const [notes, setNotes] = useState('')

  const [showSignup, setShowSignup] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [booked, setBooked] = useState<{ id: string; startsAt: string } | null>(null)

  const selectedService = services.find((s) => s.id === serviceId)

  // Reload slots when service, doctor, or date changes
  useEffect(() => {
    if (!date || !serviceId) {
      setSlots([])
      setSelectedSlot(null)
      return
    }

    let cancelled = false
    setLoadingSlots(true)
    setSelectedSlot(null)

    getPublicAvailableSlots(
      schema,
      doctorId || null,
      date,
      selectedService?.duration_min ?? 30,
    )
      .then((result) => {
        if (!cancelled) setSlots(result)
      })
      .catch(() => {
        if (!cancelled) setSlots([])
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false)
      })

    return () => {
      cancelled = true
    }
  }, [serviceId, doctorId, date, selectedService?.duration_min, schema])

  const canSubmit =
    !!serviceId &&
    !!date &&
    !!selectedSlot &&
    !!patientPhone.trim() &&
    (account ? !!patientName.trim() && !!patientEmail.trim() : true)

  function submitBooking(overrides?: { patientName?: string; patientEmail?: string }) {
    setError(null)
    startTransition(async () => {
      try {
        const result = await createPublicAppointment(schema, {
          doctorId: doctorId || null,
          serviceId,
          date,
          startTime: selectedSlot!,
          patientName: (overrides?.patientName ?? patientName).trim(),
          patientEmail: (overrides?.patientEmail ?? patientEmail).trim(),
          patientPhone: patientPhone.trim(),
          notes: notes.trim() || null,
        })
        setBooked(result)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      }
    })
  }

  function handleSubmit() {
    // Auth gate: require an account before booking.
    if (!account) {
      setError(null)
      setShowSignup(true)
      return
    }
    submitBooking()
  }

  function handleSignupSuccess(p: { id: string; name: string; email: string }) {
    setAccount({ id: p.id, name: p.name, email: p.email, phone: patientPhone })
    setPatientName(p.name)
    setPatientEmail(p.email)
    setShowSignup(false)
    submitBooking({ patientName: p.name, patientEmail: p.email })
  }

  // Success state
  if (booked) {
    const apptDate = new Date(booked.startsAt)
    return (
      <div
        className="bg-white rounded-2xl border border-slate-200/60 p-8 text-center max-w-md mx-auto"
        style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.06)' }}
      >
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ backgroundColor: `${primaryColor}18` }}
        >
          <Check className="w-8 h-8" style={{ color: primaryColor }} />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-1">Booking Confirmed!</h2>
        <p className="text-[14px] text-slate-500 mb-6">
          We&apos;ll see you on{' '}
          <strong>
            {apptDate.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
          </strong>{' '}
          at{' '}
          <strong>
            {apptDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </strong>
          .
        </p>
        <div className="text-left bg-slate-50 rounded-xl p-4 space-y-2 text-[13px]">
          <SummaryRow label="Patient">{patientName}</SummaryRow>
          <SummaryRow label="Service">{selectedService?.name}</SummaryRow>
          {doctorId && (
            <SummaryRow label="Doctor">
              {doctors.find((d) => d.id === doctorId)?.name}
            </SummaryRow>
          )}
          <SummaryRow label="Date">
            {apptDate.toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' })}
          </SummaryRow>
          <SummaryRow label="Time">
            {apptDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </SummaryRow>
          <SummaryRow label="Reference">
            <span className="font-mono text-[11px] text-slate-400">
              {booked.id.slice(0, 8).toUpperCase()}
            </span>
          </SummaryRow>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Book an Appointment</h2>
        <p className="text-[13px] text-slate-400 mt-0.5">Fill in the details below to schedule your visit.</p>
      </div>

      <div
        className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-5"
        style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
      >
        {/* Service */}
        <div className="space-y-2">
          <Label htmlFor="svc-select" className="text-[13px] font-semibold">
            Service <span className="text-red-400">*</span>
          </Label>
          <Select value={serviceId} onValueChange={(v) => v && setServiceId(v)}>
            <SelectTrigger id="svc-select">
              <SelectValue placeholder="Choose a service..." />
            </SelectTrigger>
            <SelectContent>
              {services.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name} &middot; {s.duration_min} min
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedService?.description && (
            <p className="text-[12px] text-slate-400">{selectedService.description}</p>
          )}
        </div>

        {/* Doctor (optional) */}
        {doctors.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="doc-select" className="text-[13px] font-semibold">
              Doctor <span className="text-slate-400 font-normal">(optional)</span>
            </Label>
            <Select value={doctorId || 'any'} onValueChange={(v) => setDoctorId(!v || v === 'any' ? '' : v)}>
              <SelectTrigger id="doc-select">
                <SelectValue placeholder="Any available doctor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any available doctor</SelectItem>
                {doctors.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Date */}
        <div className="space-y-2">
          <Label htmlFor="booking-date" className="text-[13px] font-semibold">
            Date <span className="text-red-400">*</span>
          </Label>
          <Input
            id="booking-date"
            type="date"
            value={date}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setDate(e.target.value)}
            disabled={!serviceId}
          />
          {!serviceId && (
            <p className="text-[12px] text-slate-400">Select a service first.</p>
          )}
        </div>

        {/* Slots */}
        {date && serviceId && (
          <div className="space-y-2">
            <Label className="text-[13px] font-semibold">Available Slots <span className="text-red-400">*</span></Label>
            {loadingSlots ? (
              <p className="text-[13px] text-slate-400">Loading slots...</p>
            ) : (
              <SlotPicker
                slots={slots}
                selectedSlot={selectedSlot}
                onSelect={setSelectedSlot}
                primaryColor={primaryColor}
              />
            )}
          </div>
        )}

        <hr className="border-slate-100" />

        {/* Patient details */}
        <div className="space-y-4">
          <p className="text-[13px] font-semibold text-slate-700">Your Details</p>
          {!account && (
            <p className="text-[12px] text-slate-400 -mt-2">
              You&apos;ll create a quick account when you book.
            </p>
          )}
          {account && (
            <div className="space-y-2">
              <Label htmlFor="pt-name" className="text-[13px]">
                Full Name <span className="text-red-400">*</span>
              </Label>
              <Input
                id="pt-name"
                placeholder="John Doe"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                readOnly
                className="bg-slate-50 text-slate-500"
              />
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {account && (
              <div className="space-y-2">
                <Label htmlFor="pt-email" className="text-[13px]">
                  Email <span className="text-red-400">*</span>
                </Label>
                <Input
                  id="pt-email"
                  type="email"
                  placeholder="john@example.com"
                  value={patientEmail}
                  onChange={(e) => setPatientEmail(e.target.value)}
                  readOnly
                  className="bg-slate-50 text-slate-500"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="pt-phone" className="text-[13px]">
                Phone <span className="text-red-400">*</span>
              </Label>
              <Input
                id="pt-phone"
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pt-notes" className="text-[13px]">
              Notes <span className="text-slate-400 font-normal">(optional)</span>
            </Label>
            <Textarea
              id="pt-notes"
              placeholder="Anything you'd like us to know..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        {error && (
          <p className="text-[13px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
        )}

        <Button
          className="w-full"
          onClick={handleSubmit}
          disabled={!canSubmit || pending}
          style={canSubmit ? { backgroundColor: primaryColor } : undefined}
        >
          {pending ? (
            <span className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
              Booking...
            </span>
          ) : account ? (
            'Book Appointment'
          ) : (
            'Sign up & Book'
          )}
        </Button>
      </div>

      {/* Signup gate modal */}
      {showSignup && (
        <PatientSignupModal
          schema={schema}
          primaryColor={primaryColor}
          onClose={() => setShowSignup(false)}
          onSuccess={handleSignupSuccess}
        />
      )}
    </div>
  )
}

function SummaryRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex gap-2 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
      <span className="w-20 shrink-0 text-slate-400">{label}</span>
      <span className="font-medium text-slate-800">{children}</span>
    </div>
  )
}
