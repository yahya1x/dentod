'use client'

import { useState, useTransition } from 'react'
import { Check, ChevronLeft, ChevronRight, MoreVertical, X, Stethoscope, Clock, Languages, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { SlotPicker } from '@/components/scheduling/slot-picker'
import { signIn } from 'next-auth/react'
import {
  getPublicAvailableSlots,
  createPublicAppointment,
  checkPatientEmail,
  getPatientPublicProfile,
  type PublicDoctor,
  type PublicService,
  type BookingPatient,
} from '@/app/booking/actions'
import { patientSignup } from '@/app/portal/auth-actions'
import type { TimeSlot } from '@/lib/scheduling/availability-engine'

interface DoctorFirstFlowProps {
  doctors: PublicDoctor[]
  services: PublicService[]
  clinicName: string
  primaryColor: string
  logoUrl: string
  schema: string
  patient: BookingPatient | null
}

const STEPS = ['Doctor', 'Service', 'Date & Time', 'Your Details', 'Confirm']

export function DoctorFirstFlow({
  doctors,
  services,
  primaryColor,
  schema,
  patient,
}: DoctorFirstFlowProps) {
  const [step, setStep] = useState(0)
  const [pending, startTransition] = useTransition()

  // Logged-in patient (from server, or set after in-flow signup)
  const [account, setAccount] = useState(patient)

  // Selections
  const [selectedDoctor, setSelectedDoctor] = useState<PublicDoctor | null>(null)
  const [selectedService, setSelectedService] = useState<PublicService | null>(null)
  const [date, setDate] = useState('')
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [loadingSlots, setLoadingSlots] = useState(false)

  // Patient details
  const [patientName, setPatientName] = useState(patient?.name ?? '')
  const [patientEmail, setPatientEmail] = useState(patient?.email ?? '')
  const [patientPhone, setPatientPhone] = useState(patient?.phone ?? '')
  const [notes, setNotes] = useState('')

  // Doctor info modal
  const [modalDoctor, setModalDoctor] = useState<PublicDoctor | null>(null)

  // Details step sub-flow
  type DetailsPhase = 'email' | 'register' | 'login'
  const [detailsPhase, setDetailsPhase] = useState<DetailsPhase>('email')
  const [checkingEmail, setCheckingEmail] = useState(false)
  const [emailCheckError, setEmailCheckError] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authLoading, setAuthLoading] = useState(false)

  // Result
  const [booked, setBooked] = useState<{ id: string; startsAt: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleDateChange(val: string) {
    setDate(val)
    setSelectedSlot(null)
    setSlots([])
    if (!val || !selectedService) return
    setLoadingSlots(true)
    try {
      const result = await getPublicAvailableSlots(
        schema,
        selectedDoctor?.id ?? null,
        val,
        selectedService.duration_min,
      )
      setSlots(result)
    } catch {
      // silent - no slots shown
    } finally {
      setLoadingSlots(false)
    }
  }

  function canAdvance(): boolean {
    if (step === 0) return !!selectedDoctor
    if (step === 1) return !!selectedService
    if (step === 2) return !!date && !!selectedSlot
    if (step === 3) return !!account && !!patientPhone.trim()
    return true
  }

  function handleNext() {
    setStep((s) => s + 1)
  }

  function handleBack() {
    if (step === 3 && !account) {
      setDetailsPhase('email')
      setPassword('')
      setConfirmPassword('')
      setAuthError(null)
      setEmailCheckError(null)
    }
    setStep((s) => Math.max(0, s - 1))
  }

  async function handleEmailCheck() {
    setEmailCheckError(null)
    setCheckingEmail(true)
    try {
      const { exists } = await checkPatientEmail(schema, patientEmail)
      setDetailsPhase(exists ? 'login' : 'register')
    } catch {
      setEmailCheckError('Unable to check email. Please try again.')
    } finally {
      setCheckingEmail(false)
    }
  }

  async function handleRegister() {
    setAuthError(null)
    if (!patientName.trim()) return setAuthError('Please enter your full name.')
    if (!patientPhone.trim()) return setAuthError('Please enter your phone number.')
    if (password.length < 6) return setAuthError('Password must be at least 6 characters.')
    if (password !== confirmPassword) return setAuthError('Passwords do not match.')
    setAuthLoading(true)
    try {
      await patientSignup(schema, {
        name: patientName.trim(),
        email: patientEmail.trim(),
        password,
        phone: patientPhone.trim(),
      })
      const result = await signIn('credentials', {
        email: patientEmail.trim().toLowerCase(),
        password,
        portal: 'patient',
        redirect: false,
      })
      if (result?.error) {
        setAuthError('Account created, but sign-in failed. Please try logging in.')
        return
      }
      setAccount({ id: '', name: patientName.trim(), email: patientEmail.trim().toLowerCase(), phone: patientPhone.trim() })
      setStep(4)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.'
      setAuthError(msg === 'EMAIL_EXISTS' ? 'This email is already registered.' : msg)
    } finally {
      setAuthLoading(false)
    }
  }

  async function handleLogin() {
    setAuthError(null)
    setAuthLoading(true)
    try {
      const result = await signIn('credentials', {
        email: patientEmail.trim().toLowerCase(),
        password,
        portal: 'patient',
        redirect: false,
      })
      if (result?.error) {
        setAuthError('Incorrect password. Please try again.')
        return
      }
      const profile = await getPatientPublicProfile(schema, patientEmail.trim())
      setPatientName(profile?.name ?? '')
      setPatientPhone(profile?.phone ?? '')
      setAccount({ id: '', name: profile?.name ?? '', email: patientEmail.trim().toLowerCase(), phone: profile?.phone ?? '' })
      setStep(4)
    } catch {
      setAuthError('Login failed. Please try again.')
    } finally {
      setAuthLoading(false)
    }
  }

  function handleSubmit() {
    setError(null)
    startTransition(async () => {
      try {
        const result = await createPublicAppointment(schema, {
          doctorId: selectedDoctor?.id ?? null,
          serviceId: selectedService!.id,
          date,
          startTime: selectedSlot!,
          patientName: patientName.trim(),
          patientEmail: patientEmail.trim(),
          patientPhone: patientPhone.trim(),
          notes: notes.trim() || null,
        })
        setBooked(result)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      }
    })
  }

  // Success state
  if (booked) {
    const apptDate = new Date(booked.startsAt)
    return (
      <div className="bg-white rounded-2xl border border-slate-200/60 p-8 text-center max-w-md mx-auto"
        style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.06)' }}>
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
          <BookingRow label="Patient">{patientName}</BookingRow>
          <BookingRow label="Service">{selectedService?.name}</BookingRow>
          {selectedDoctor && <BookingRow label="Doctor">{selectedDoctor.name}</BookingRow>}
          <BookingRow label="Date">
            {apptDate.toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' })}
          </BookingRow>
          <BookingRow label="Time">
            {apptDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </BookingRow>
          <BookingRow label="Reference">
            <span className="font-mono text-[11px] text-slate-400">{booked.id.slice(0, 8).toUpperCase()}</span>
          </BookingRow>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto">
      {/* Step indicator */}
      <div className="flex items-center gap-1 mb-6">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-1">
            <div
              className="flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold transition-all"
              style={
                i < step
                  ? { backgroundColor: primaryColor, color: '#fff' }
                  : i === step
                  ? { backgroundColor: primaryColor, color: '#fff', opacity: 1 }
                  : { backgroundColor: '#e2e8f0', color: '#94a3b8' }
              }
            >
              {i < step ? <Check className="w-3 h-3" /> : i + 1}
            </div>
            <span
              className="text-[11px] hidden sm:inline"
              style={{ color: i === step ? primaryColor : '#94a3b8' }}
            >
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <div className="w-4 h-px bg-slate-200 mx-1" />
            )}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/60 p-6"
        style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>

        {/* Step 0: Choose Doctor */}
        {step === 0 && (
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Choose a Doctor</h2>
            <p className="text-[13px] text-slate-400 mb-4">Pick the doctor you&apos;d like to see.</p>
            {doctors.length === 0 ? (
              <p className="text-[13px] text-slate-400 italic">No doctors available at the moment.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {doctors.map((doc) => (
                  <div key={doc.id} className="relative">
                    {/* 3-dots info button */}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setModalDoctor(doc) }}
                      className="absolute top-2 right-2 z-10 w-6 h-6 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                      title="View profile"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedDoctor(doc)}
                      className="w-full flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all text-center"
                      style={
                        selectedDoctor?.id === doc.id
                          ? { borderColor: primaryColor, backgroundColor: `${primaryColor}0d` }
                          : { borderColor: '#e2e8f0', backgroundColor: '#fff' }
                      }
                    >
                      {doc.avatar_url ? (
                        <img src={doc.avatar_url} alt={doc.name} className="w-14 h-14 rounded-full object-cover" />
                      ) : (
                        <div
                          className="w-14 h-14 rounded-full flex items-center justify-center text-white text-lg font-bold"
                          style={{ backgroundColor: primaryColor }}
                        >
                          {doc.name.charAt(0)}
                        </div>
                      )}
                      <span className="text-[13px] font-semibold text-slate-800">{doc.name}</span>
                      {selectedDoctor?.id === doc.id && (
                        <Check className="w-3.5 h-3.5" style={{ color: primaryColor }} />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 1: Choose Service */}
        {step === 1 && (
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Choose a Service</h2>
            <p className="text-[13px] text-slate-400 mb-4">What are you coming in for?</p>
            {services.length === 0 ? (
              <p className="text-[13px] text-slate-400 italic">No services available.</p>
            ) : (
              <div className="space-y-2">
                {services.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => setSelectedService(svc)}
                    className="w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all text-left"
                    style={
                      selectedService?.id === svc.id
                        ? { borderColor: primaryColor, backgroundColor: `${primaryColor}0d` }
                        : { borderColor: '#e2e8f0', backgroundColor: '#fff' }
                    }
                  >
                    <div>
                      <p className="text-[14px] font-semibold text-slate-800">{svc.name}</p>
                      {svc.description && (
                        <p className="text-[12px] text-slate-400 mt-0.5">{svc.description}</p>
                      )}
                      <p className="text-[12px] text-slate-500 mt-1">
                        {svc.duration_min} min &middot;{' '}
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(svc.price))}
                      </p>
                    </div>
                    {selectedService?.id === svc.id && (
                      <Check className="w-4 h-4 shrink-0" style={{ color: primaryColor }} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Date & Time */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Choose Date & Time</h2>
              <p className="text-[13px] text-slate-400">
                Booking with{' '}
                <strong className="text-slate-600">{selectedDoctor?.name}</strong>
                {' '}for{' '}
                <strong className="text-slate-600">{selectedService?.name}</strong>
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="booking-date" className="text-[13px] font-semibold">Date</Label>
              <Input
                id="booking-date"
                type="date"
                value={date}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => handleDateChange(e.target.value)}
              />
            </div>
            {date && (
              <div className="space-y-2">
                <Label className="text-[13px] font-semibold">Available Slots</Label>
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

        {/* Step 3: Patient Details */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Your Details</h2>
              <p className="text-[13px] text-slate-400">We need a few details to complete your booking.</p>
            </div>

            {/* Already logged in: phone + notes only */}
            {account ? (
              <>
                <div className="space-y-2">
                  <Label className="text-[13px] font-semibold">Full Name</Label>
                  <Input value={patientName} readOnly className="bg-slate-50 text-slate-500" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[13px] font-semibold">Email</Label>
                  <Input type="email" value={patientEmail} readOnly className="bg-slate-50 text-slate-500" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt-phone" className="text-[13px] font-semibold">Phone <span className="text-red-400">*</span></Label>
                  <Input
                    id="pt-phone"
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt-notes" className="text-[13px] font-semibold">
                    Notes <span className="text-slate-400 font-normal">(optional)</span>
                  </Label>
                  <Textarea
                    id="pt-notes"
                    placeholder="Anything you'd like us to know before your appointment..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                  />
                </div>
              </>
            ) : detailsPhase === 'email' ? (
              /* Phase 1: email check */
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="pt-email" className="text-[13px] font-semibold">Email <span className="text-red-400">*</span></Label>
                  <Input
                    id="pt-email"
                    type="email"
                    placeholder="john@example.com"
                    value={patientEmail}
                    onChange={(e) => { setPatientEmail(e.target.value); setEmailCheckError(null) }}
                  />
                  {emailCheckError && (
                    <p className="text-[12px] text-red-500">{emailCheckError}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleEmailCheck}
                  disabled={!patientEmail.trim() || checkingEmail}
                  className="w-full h-10 rounded-lg text-white text-sm font-semibold transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ backgroundColor: primaryColor }}
                >
                  {checkingEmail ? (
                    <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Checking...</>
                  ) : 'Continue'}
                </button>
              </div>
            ) : detailsPhase === 'register' ? (
              /* Phase 2a: new user registration */
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-[13px] bg-slate-50 rounded-lg px-3 py-2">
                  <span className="text-slate-500">Creating account for</span>
                  <span className="font-semibold text-slate-700 truncate">{patientEmail}</span>
                  <button
                    type="button"
                    onClick={() => { setDetailsPhase('email'); setPassword(''); setConfirmPassword(''); setAuthError(null) }}
                    className="ml-auto shrink-0 text-[12px] underline"
                    style={{ color: primaryColor }}
                  >Change</button>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt-name" className="text-[13px] font-semibold">Full Name <span className="text-red-400">*</span></Label>
                  <Input id="pt-name" placeholder="John Doe" value={patientName} onChange={(e) => setPatientName(e.target.value)} disabled={authLoading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt-phone" className="text-[13px] font-semibold">Phone <span className="text-red-400">*</span></Label>
                  <Input id="pt-phone" type="tel" placeholder="+1 (555) 000-0000" value={patientPhone} onChange={(e) => setPatientPhone(e.target.value)} disabled={authLoading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt-password" className="text-[13px] font-semibold">Password <span className="text-red-400">*</span></Label>
                  <div className="relative">
                    <Input id="pt-password" type={showPassword ? 'text' : 'password'} placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" disabled={authLoading} />
                    <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt-confirm" className="text-[13px] font-semibold">Confirm Password <span className="text-red-400">*</span></Label>
                  <Input id="pt-confirm" type={showPassword ? 'text' : 'password'} placeholder="Re-enter your password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={authLoading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt-notes" className="text-[13px] font-semibold">Notes <span className="text-slate-400 font-normal">(optional)</span></Label>
                  <Textarea id="pt-notes" placeholder="Anything you'd like us to know..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} disabled={authLoading} />
                </div>
                {authError && <p className="text-[12px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{authError}</p>}
                <button
                  type="button"
                  onClick={handleRegister}
                  disabled={authLoading}
                  className="w-full h-10 rounded-lg text-white text-sm font-semibold transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ backgroundColor: primaryColor }}
                >
                  {authLoading ? (
                    <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Creating account...</>
                  ) : 'Create Account & Continue'}
                </button>
              </div>
            ) : (
              /* Phase 2b: existing user login */
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-[13px] bg-slate-50 rounded-lg px-3 py-2">
                  <span className="text-slate-500">Logging in as</span>
                  <span className="font-semibold text-slate-700 truncate">{patientEmail}</span>
                  <button
                    type="button"
                    onClick={() => { setDetailsPhase('email'); setPassword(''); setAuthError(null) }}
                    className="ml-auto shrink-0 text-[12px] underline"
                    style={{ color: primaryColor }}
                  >Change</button>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt-login-pw" className="text-[13px] font-semibold">Password <span className="text-red-400">*</span></Label>
                  <div className="relative">
                    <Input id="pt-login-pw" type={showPassword ? 'text' : 'password'} placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" disabled={authLoading} />
                    <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                {authError && <p className="text-[12px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{authError}</p>}
                <button
                  type="button"
                  onClick={handleLogin}
                  disabled={authLoading}
                  className="w-full h-10 rounded-lg text-white text-sm font-semibold transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ backgroundColor: primaryColor }}
                >
                  {authLoading ? (
                    <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Logging in...</>
                  ) : 'Login & Continue'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Confirmation */}
        {step === 4 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Confirm Your Booking</h2>
              <p className="text-[13px] text-slate-400">Please review your details before confirming.</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-[13px]">
              <BookingRow label="Doctor">{selectedDoctor?.name}</BookingRow>
              <BookingRow label="Service">{selectedService?.name}</BookingRow>
              <BookingRow label="Date">
                {new Date(date + 'T00:00:00').toLocaleDateString([], {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                })}
              </BookingRow>
              <BookingRow label="Time">{selectedSlot}</BookingRow>
              <BookingRow label="Patient">{patientName}</BookingRow>
              <BookingRow label="Email">{patientEmail}</BookingRow>
              <BookingRow label="Phone">{patientPhone}</BookingRow>
              {notes && <BookingRow label="Notes">{notes}</BookingRow>}
            </div>
            {error && (
              <p className="text-[13px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-5">
        <Button
          variant="outline"
          size="sm"
          onClick={handleBack}
          disabled={step === 0 || pending}
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </Button>

        {step < STEPS.length - 1 ? (
          <Button
            size="sm"
            onClick={handleNext}
            disabled={!canAdvance() || pending}
            style={canAdvance() ? { backgroundColor: primaryColor } : undefined}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={pending}
            style={{ backgroundColor: primaryColor }}
          >
            {pending ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                Booking...
              </span>
            ) : (
              'Confirm Booking'
            )}
          </Button>
        )}
      </div>

      {/* Doctor profile modal */}
      {modalDoctor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(15,23,42,0.45)' }}
          onClick={() => setModalDoctor(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header band with avatar centred inside */}
            <div className="relative flex flex-col items-center pt-8 pb-4 px-6" style={{ background: `linear-gradient(135deg, ${primaryColor}cc, ${primaryColor})` }}>
              <button
                type="button"
                onClick={() => setModalDoctor(null)}
                className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>

              {modalDoctor.avatar_url ? (
                <img
                  src={modalDoctor.avatar_url}
                  alt={modalDoctor.name}
                  className="w-20 h-20 rounded-full object-cover ring-4 ring-white shadow-md"
                />
              ) : (
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-bold ring-4 ring-white/40 shadow-md"
                  style={{ backgroundColor: `${primaryColor}99` }}
                >
                  {modalDoctor.name.charAt(0)}
                </div>
              )}
            </div>

            <div className="flex flex-col items-center px-6 pb-6 pt-3">

              <h3 className="mt-3 text-lg font-bold text-slate-900 text-center">{modalDoctor.name}</h3>
              {modalDoctor.specialization && (
                <p className="text-sm font-medium mt-0.5" style={{ color: primaryColor }}>{modalDoctor.specialization}</p>
              )}
              {modalDoctor.qualification && (
                <p className="text-[12px] text-slate-500 mt-0.5">{modalDoctor.qualification}</p>
              )}

              {/* Stats row */}
              {(modalDoctor.experience_years || modalDoctor.languages) && (
                <div className="flex gap-3 mt-4 w-full">
                  {modalDoctor.experience_years != null && (
                    <div className="flex-1 flex flex-col items-center gap-1 bg-slate-50 rounded-xl p-3">
                      <Clock className="w-4 h-4 text-slate-400" />
                      <span className="text-[13px] font-bold text-slate-800">{modalDoctor.experience_years}+ yrs</span>
                      <span className="text-[10px] text-slate-400">Experience</span>
                    </div>
                  )}
                  {modalDoctor.languages && (
                    <div className="flex-1 flex flex-col items-center gap-1 bg-slate-50 rounded-xl p-3">
                      <Languages className="w-4 h-4 text-slate-400" />
                      <span className="text-[12px] font-semibold text-slate-800 text-center leading-tight">{modalDoctor.languages}</span>
                      <span className="text-[10px] text-slate-400">Languages</span>
                    </div>
                  )}
                </div>
              )}

              {/* Bio */}
              {modalDoctor.bio && (
                <div className="mt-4 w-full">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Stethoscope className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">About</span>
                  </div>
                  <p className="text-[13px] text-slate-600 leading-relaxed">{modalDoctor.bio}</p>
                </div>
              )}

              {/* Select button */}
              <button
                type="button"
                onClick={() => { setSelectedDoctor(modalDoctor); setModalDoctor(null) }}
                className="mt-5 w-full py-2.5 rounded-xl text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: primaryColor }}
              >
                {selectedDoctor?.id === modalDoctor.id ? (
                  <span className="flex items-center justify-center gap-2"><Check className="w-4 h-4" /> Selected</span>
                ) : (
                  'Select this Doctor'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function BookingRow({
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
