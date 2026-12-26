import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { ResetPasswordForm } from './reset-form'

export const metadata: Metadata = { title: 'Reset Password' }

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  const h = await headers()
  const schema = h.get('x-tenant-schema') ?? ''
  const tenantName = h.get('x-tenant-name') ?? 'Clinic'
  const tenantLogo = h.get('x-tenant-logo') ?? ''
  const primaryColor = h.get('x-tenant-primary') ?? '#6366f1'

  return (
    <ResetPasswordForm
      schema={schema}
      token={token ?? ''}
      clinicName={tenantName}
      logoUrl={tenantLogo}
      primaryColor={primaryColor}
    />
  )
}
