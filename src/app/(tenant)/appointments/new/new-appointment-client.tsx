'use client'

import { useState, useTransition, useCallback, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Search, ChevronRight, ChevronLeft, Check } from 'lucide-react'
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
import { StepIndicator } from '@/components/step-indicator'
import { useTenant } from '@/components/tenant/tenant-context'
import {
  searchPatients,
  getAvailableSlotsForDate,
  createAppointment,
  type PatientSearchResult,
  type ServiceOption,
  type DoctorOption,
} from './actions'
import type { TimeSlot } from '@/lib/scheduling/availability-engine'

const STEPS = ['Patient', 'Service', 'Date & Time', 'Notes', 'Review']

interface NewAppointmentClientProps {
  services: ServiceOption[]
  doctors: DoctorOption[]
  initialPatientId?: string
  initialPatientName?: string
}

export function NewAppointmentClient({
  services,
  doctors,
  initialPatientId,
  initialPatientName,
}: NewAppointmentClientProps) {
  const { isMultiDoctor, primaryColor } = useTenant()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [step, setStep] = useState(0)
  const [pending, startTransition] = useTransition()

  // Patient
  const [patientQuery, setPatientQuery] = useState(initialPatientName ?? '')
  const [patientResults, setPatientResults] = useState<PatientSearchResult[]>([])
  const [selectedPatient, setSelectedPatient] =
    useState<PatientSearchResult | null>(
      initialPatientId
        ? { id: initialPatientId, full_name: initialPatientName ?? '', email: null, phone: null }
        : null,
    )
  const [showDropdown, setShowDropdown] = useState(false)
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Service
  const [serviceId, setServiceId] = useState('')
  const selectedService = services.find((s) => s.id === serviceId)

  // Doctor
  const [doctorId, setDoctorId] = useState(
    isMultiDoctor && doctors.length === 1 ? doctors[0].id : '',
  )

  // Date & Time
  const preDate = searchParams.get('date') ?? ''
  const preTime = searchParams.get('time') ?? ''
  const [date, setDate] = useState(preDate)
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<string | null>(
    preTime || null,
  )
  const [loadingSlots, setLoadingSlots] = useState(false)

  // Notes
  const [notes, setNotes] = useState('')

  // Patient search
  const handlePatientQuery = useCallback((q: string) => {
    setPatientQuery(q)
    setSelectedPatient(null)
    if (searchDebounce.current) clearTimeout(searchDebounce.current)
    if (!q.trim()) {
      setPatientResults([])
      setShowDropdown(false)
      return
    }
    searchDebounce.current = setTimeout(async () => {
      const results = await searchPatients(q)
      setPatientResults(results)
      setShowDropdown(true)
    }, 300)
  }, [])

  function selectPatient(p: PatientSearchResult) {
    setSelectedPatient(p)
    setPatientQuery(p.full_name)
    setShowDropdown(false)
  }

  async function handleDateChange(val: string) {
    setDate(val)
    setSelectedSlot(null)
    setSlots([])
    if (!val || !serviceId) return
    setLoadingSlots(true)
    try {
      const duration = selectedService?.duration_min ?? 30
      const result = await getAvailableSlotsForDate(
        val,
        isMultiDoctor ? doctorId || null : null,
        duration,
      )
      setSlots(result)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load slots')
    } finally {
      setLoadingSlots(false)
    }
  }

  async function handleDoctorChange(val: string | null) {
    if (!val) return
    setDoctorId(val)
    setSelectedSlot(null)
    setSlots([])
    if (!date || !serviceId) return
    setLoadingSlots(true)
    try {
      const duration = selectedService?.duration_min ?? 30
      const result = await getAvailableSlotsForDate(
        date,
        val || null,
        duration,
      )
      setSlots(result)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load slots')
    } finally {
      setLoadingSlots(false)
    }
  }

  function canAdvance(): boolean {
    if (step === 0) return !!selectedPatient
    if (step === 1) return !!serviceId
    if (step === 2) return !!date && !!selectedSlot
    return true
  }

  function handleSubmit() {
    startTransition(async () => {
      try {
        const id = await createAppointment({
          patientId: selectedPatient!.id,
          serviceId,
          doctorId: isMultiDoctor ? doctorId || null : null,
          date,
          startTime: selectedSlot!,
          notes: notes.trim() || null,
        })
        toast.success('Appointment booked')
        router.push('/appointments')
        void id
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to book appointment')
      }
    })
  }

  const stepSteps = isMultiDoctor
    ? ['Patient', 'Service', 'Doctor', 'Date & Time', 'Notes', 'Review']
    : STEPS

  return (
    <div className="max-w-lg mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          New Appointment
        </h1>
        <p className="text-[14px] text-slate-400 mt-0.5">
          Step {step + 1} of {stepSteps.length}
        </p>
      </div>

      <StepIndicator steps={stepSteps.map((s) => ({ label: s }))} currentStep={step} />

      <div className="mt-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        {/* Step 0: Patient */}
        {step === 0 && (
          <div className="space-y-3">
            <Label htmlFor="patient-search" className="text-[14px] font-semibold">
              Search Patient
            </Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <Input
                id="patient-search"
                className="pl-8"
                placeholder="Name, email or phone..."
                value={patientQuery}
                onChange={(e) => handlePatientQuery(e.target.value)}
                onFocus={() => patientResults.length > 0 && setShowDropdown(true)}
                autoComplete="off"
              />
              {showDropdown && patientResults.length > 0 && (
                <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-md overflow-hidden">
                  {patientResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center gap-2 text-[13px]"
                      onMouseDown={() => selectPatient(p)}
                    >
                      <div>
                        <p className="font-medium text-slate-800">{p.full_name}</p>
                        <p className="text-slate-400">{p.email ?? p.phone ?? ''}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {selectedPatient && (
              <p className="text-[13px] text-emerald-600 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {selectedPatient.full_name} selected
              </p>
            )}
          </div>
        )}

        {/* Step 1: Service */}
        {step === 1 && (
          <div className="space-y-3">
            <Label className="text-[14px] font-semibold">Select Service</Label>
            <Select value={serviceId} onValueChange={(v) => v && setServiceId(v)}>
              <SelectTrigger>
                <span className="flex flex-1 text-left line-clamp-1">
                  {selectedService?.name ?? <span className="text-muted-foreground">Choose a service...</span>}
                </span>
              </SelectTrigger>
              <SelectContent>
                {services.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedService && (
              <div className="bg-slate-50 rounded-lg p-3 text-[13px] space-y-1">
                <p className="text-slate-700">
                  Duration: <strong>{selectedService.duration_min} min</strong>
                </p>
                <p className="text-slate-700">
                  Price:{' '}
                  <strong>
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                    }).format(Number(selectedService.price))}
                  </strong>
                </p>
              </div>
            )}
          </div>
        )}

        {/* Step 2 (multi) or Step 2 (single): Doctor */}
        {isMultiDoctor && step === 2 && (
          <div className="space-y-3">
            <Label className="text-[14px] font-semibold">Select Doctor</Label>
            <Select value={doctorId} onValueChange={handleDoctorChange}>
              <SelectTrigger>
                <span className="flex flex-1 text-left line-clamp-1">
                  {doctors.find(d => d.id === doctorId)?.name ?? <span className="text-muted-foreground">Choose a doctor...</span>}
                </span>
              </SelectTrigger>
              <SelectContent>
                {doctors.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Date & Time step */}
        {step === (isMultiDoctor ? 3 : 2) && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="appt-date" className="text-[14px] font-semibold">
                Date
              </Label>
              <Input
                id="appt-date"
                type="date"
                value={date}
                onChange={(e) => handleDateChange(e.target.value)}
                min={new Date().toISOString().slice(0, 10)}
              />
            </div>
            {date && (
              <div className="space-y-2">
                <Label className="text-[14px] font-semibold">
                  Available Slots
                </Label>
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
          </div>
        )}

        {/* Notes step */}
        {step === (isMultiDoctor ? 4 : 3) && (
          <div className="space-y-2">
            <Label htmlFor="appt-notes" className="text-[14px] font-semibold">
              Notes <span className="text-slate-400 font-normal">(optional)</span>
            </Label>
            <Textarea
              id="appt-notes"
              placeholder="Any additional notes for this appointment..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
            />
          </div>
        )}

        {/* Review step */}
        {step === (isMultiDoctor ? 5 : 4) && (
          <div className="space-y-3 text-[14px]">
            <h3 className="font-semibold text-slate-800">Review & Confirm</h3>
            <ReviewRow label="Patient">{selectedPatient?.full_name}</ReviewRow>
            <ReviewRow label="Service">{selectedService?.name}</ReviewRow>
            {isMultiDoctor && (
              <ReviewRow label="Doctor">
                {doctors.find((d) => d.id === doctorId)?.name ?? '—'}
              </ReviewRow>
            )}
            <ReviewRow label="Date">{date}</ReviewRow>
            <ReviewRow label="Time">{selectedSlot}</ReviewRow>
            {notes && <ReviewRow label="Notes">{notes}</ReviewRow>}
          </div>
        )}
      </div>

      {/* Navigation buttons */}
      <div className="flex items-center justify-between mt-5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0 || pending}
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </Button>

        {step < stepSteps.length - 1 ? (
          <Button
            size="sm"
            onClick={() => setStep((s) => s + 1)}
            disabled={!canAdvance() || pending}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </Button>
        ) : (
          <Button size="sm" onClick={handleSubmit} disabled={pending}>
            {pending ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                Booking...
              </span>
            ) : (
              'Book Appointment'
            )}
          </Button>
        )}
      </div>
    </div>
  )
}

function ReviewRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex gap-2 border-b border-slate-100 pb-2">
      <span className="w-24 flex-shrink-0 text-slate-400">{label}</span>
      <span className="font-medium text-slate-800">{children}</span>
    </div>
  )
}
