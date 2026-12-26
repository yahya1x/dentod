import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getActiveServices, getActiveDoctors } from './actions'
import { NewAppointmentClient } from './new-appointment-client'

export const metadata: Metadata = { title: 'New Appointment' }

interface NewAppointmentPageProps {
  searchParams: Promise<{ patient?: string; patient_name?: string }>
}

export default async function NewAppointmentPage({
  searchParams,
}: NewAppointmentPageProps) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const params = await searchParams
  const initialPatientId = params.patient
  const initialPatientName = params.patient_name

  const [services, doctors] = await Promise.all([
    getActiveServices(),
    getActiveDoctors(),
  ])

  return (
    <NewAppointmentClient
      services={services}
      doctors={doctors}
      initialPatientId={initialPatientId}
      initialPatientName={initialPatientName}
    />
  )
}
