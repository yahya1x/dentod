import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getPatients } from './actions'
import { PatientsClient } from './patients-client'

export const metadata: Metadata = { title: 'Patients' }

export default async function PatientsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const patients = await getPatients()

  return <PatientsClient patients={patients} />
}
