'use client'

import { useRouter } from 'next/navigation'
import { PatientForm } from '@/components/patients/patient-form'
import { createPatient } from '../actions'

export function PatientFormPage() {
  const router = useRouter()

  async function handleSave(formData: FormData) {
    const id = await createPatient(formData)
    router.push(`/patients/${id}`)
  }

  return <PatientForm onSave={handleSave} />
}
