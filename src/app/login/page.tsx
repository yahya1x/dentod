import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { TenantLoginForm } from './login-form'

export const metadata: Metadata = { title: 'Login' }

export default async function LoginPage() {
  const session = await auth()
  if (session?.user?.role === 'patient') redirect('/portal')
  if (session?.user) redirect('/dashboard')

  const h = await headers()
  const tenantName = h.get('x-tenant-name') ?? 'Clinic'
  const tenantLogo = h.get('x-tenant-logo') ?? ''
  const primaryColor = h.get('x-tenant-primary') ?? '#6366f1'

  return <TenantLoginForm clinicName={tenantName} logoUrl={tenantLogo} primaryColor={primaryColor} />
}
