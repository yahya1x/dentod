'use client'

import { useState, useTransition } from 'react'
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
import type { PatientRow } from '@/app/(tenant)/patients/actions'

interface PatientFormProps {
  patient?: PatientRow
  onSave: (formData: FormData) => Promise<void>
  loading?: boolean
}

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
]

const BLOOD_TYPE_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export function PatientForm({ patient, onSave, loading }: PatientFormProps) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [gender, setGender] = useState(patient?.gender ?? '')
  const [bloodType, setBloodType] = useState(patient?.blood_type ?? '')

  const busy = loading || isPending

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const form = e.currentTarget
    const formData = new FormData(form)
    // inject selects (not auto-included for controlled selects)
    formData.set('gender', gender)
    formData.set('blood_type', bloodType)

    startTransition(async () => {
      try {
        await onSave(formData)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Full Name */}
      <div className="space-y-1.5">
        <Label htmlFor="full_name">Full Name <span className="text-red-500">*</span></Label>
        <Input
          id="full_name"
          name="full_name"
          required
          defaultValue={patient?.full_name ?? ''}
          placeholder="Jane Smith"
          disabled={busy}
        />
      </div>

      {/* Email + Phone */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={patient?.email ?? ''}
            placeholder="jane@example.com"
            disabled={busy}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={patient?.phone ?? ''}
            placeholder="+1 555 000 0000"
            disabled={busy}
          />
        </div>
      </div>

      {/* DOB + Gender */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="date_of_birth">Date of Birth</Label>
          <Input
            id="date_of_birth"
            name="date_of_birth"
            type="date"
            defaultValue={patient?.date_of_birth?.slice(0, 10) ?? ''}
            disabled={busy}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Gender</Label>
          <Select value={gender} onValueChange={(v) => v && setGender(v)} disabled={busy}>
            <SelectTrigger>
              <SelectValue placeholder="Select gender" />
            </SelectTrigger>
            <SelectContent>
              {GENDER_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Blood Type */}
      <div className="space-y-1.5">
        <Label>Blood Type</Label>
        <Select value={bloodType} onValueChange={(v) => v && setBloodType(v)} disabled={busy}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            {BLOOD_TYPE_OPTIONS.map((bt) => (
              <SelectItem key={bt} value={bt}>
                {bt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Address */}
      <div className="space-y-1.5">
        <Label htmlFor="address">Address</Label>
        <Textarea
          id="address"
          name="address"
          defaultValue={patient?.address ?? ''}
          placeholder="123 Main St, City, State"
          rows={2}
          disabled={busy}
        />
      </div>

      {/* Allergies */}
      <div className="space-y-1.5">
        <Label htmlFor="allergies">Allergies</Label>
        <Textarea
          id="allergies"
          name="allergies"
          defaultValue={patient?.allergies ?? ''}
          placeholder="Penicillin, latex..."
          rows={2}
          disabled={busy}
        />
      </div>

      {/* Emergency Contact */}
      <div className="space-y-1.5">
        <Label htmlFor="emergency_contact">Emergency Contact</Label>
        <Input
          id="emergency_contact"
          name="emergency_contact"
          defaultValue={patient?.emergency_contact ?? ''}
          placeholder="Name — +1 555 000 0000"
          disabled={busy}
        />
      </div>

      {/* Medical History */}
      <div className="space-y-1.5">
        <Label htmlFor="medical_history">Medical History</Label>
        <Textarea
          id="medical_history"
          name="medical_history"
          defaultValue={patient?.medical_history ?? ''}
          placeholder="Relevant conditions, surgeries, medications..."
          rows={3}
          disabled={busy}
        />
      </div>

      {/* Notes */}
      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          defaultValue={patient?.notes ?? ''}
          placeholder="Internal notes..."
          rows={2}
          disabled={busy}
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : patient ? 'Save Changes' : 'Create Patient'}
        </Button>
      </div>
    </form>
  )
}
