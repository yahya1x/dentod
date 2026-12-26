import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getAppointments, getDoctorsList } from './actions'
import { AppointmentsClient } from './appointments-client'

export const metadata: Metadata = { title: 'Appointments' }

export default async function AppointmentsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const today = new Date().toISOString().slice(0, 10)
  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10)

  const [appointments, doctors] = await Promise.all([
    getAppointments(today, tomorrow),
    getDoctorsList(),
  ])

  return (
    <AppointmentsClient
      initialAppointments={appointments}
      doctors={doctors}
      initialDate={today}
    />
  )
}
