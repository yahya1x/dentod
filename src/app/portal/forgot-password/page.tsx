import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { ForgotPasswordForm } from './forgot-form'

export const metadata: Metadata = { title: 'Forgot Password' }

export default async function ForgotPasswordPage() {
  const h = await headers()
  const schema = h.get('x-tenant-schema') ?? ''
  const tenantName = h.get('x-tenant-name') ?? 'Clinic'
  const tenantLogo = h.get('x-tenant-logo') ?? ''
  const primaryColor = h.get('x-tenant-primary') ?? '#6366f1'

  return (
    <ForgotPasswordForm
      schema={schema}
      clinicName={tenantName}
      logoUrl={tenantLogo}
      primaryColor={primaryColor}
    />
  )
}
