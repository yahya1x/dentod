import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { TenantProvider } from '@/components/tenant/tenant-context'
import { TenantShell } from '@/components/tenant/tenant-shell'
import type { ReactNode } from 'react'

export default async function TenantLayout({ children }: { children: ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role === 'patient') redirect('/portal')

  const tenant = await getTenantHeaders()

  return (
    <TenantProvider
      value={{
        name: tenant.name,
        primaryColor: tenant.primaryColor,
        secondaryColor: tenant.secondaryColor,
        logoUrl: tenant.logoUrl,
        modules: tenant.modules,
        isMultiDoctor: tenant.isMultiDoctor,
        bookingFlow: tenant.bookingFlow,
        user: {
          id: session.user.id,
          name: session.user.name ?? '',
          email: session.user.email ?? '',
          role: session.user.role,
        },
      }}
    >
      <TenantShell>{children}</TenantShell>
    </TenantProvider>
  )
}
