import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { PageHeader } from '@/components/page-header'
import { PatientFormPage } from './patient-form-page'

export const metadata: Metadata = { title: 'New Patient' }

export default async function NewPatientPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <div>
      <PageHeader
        title="New Patient"
        description="Add a new patient to your clinic records"
      />
      <div className="max-w-2xl">
        <div
          className="bg-white rounded-2xl border border-slate-200/60 p-6"
          style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)' }}
        >
          <PatientFormPage />
        </div>
      </div>
    </div>
  )
}
