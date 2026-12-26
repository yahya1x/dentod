import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { PatientLoginForm } from './login-form'

export const metadata: Metadata = { title: 'Patient Login' }

export default async function PatientLoginPage() {
  const session = await auth()
  if (session?.user?.role === 'patient') redirect('/portal')

  const h = await headers()
  const tenantName = h.get('x-tenant-name') ?? 'Clinic'
  const tenantLogo = h.get('x-tenant-logo') ?? ''
  const primaryColor = h.get('x-tenant-primary') ?? '#6366f1'

  return <PatientLoginForm clinicName={tenantName} logoUrl={tenantLogo} primaryColor={primaryColor} />
}
