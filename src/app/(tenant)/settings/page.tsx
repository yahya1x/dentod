import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'
import { PageHeader } from '@/components/page-header'

export const metadata: Metadata = { title: 'Settings' }
import { SettingsClient } from './settings-client'
import { getPostOpTemplates } from './postop-actions'
import { getStaff } from './staff-actions'

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role !== 'clinic_admin') redirect('/dashboard')

  const tenant = await getTenantHeaders()
  const tenantRecord = await prisma.tenant.findUnique({
    where: { id: tenant.tenantId },
  })
  if (!tenantRecord) redirect('/dashboard')

  // Fetch services for post-op template form
  const services = await prisma.$queryRawUnsafe<Array<{ id: string; name: string }>>(
    `SELECT id, name FROM "${tenant.schema}".services WHERE is_active = true ORDER BY name ASC`
  )

  // Fetch post-op templates if module enabled
  const postOpTemplates = tenant.modules.includes('post_op')
    ? await getPostOpTemplates().catch(() => [])
    : []

  // Fetch staff members
  const staff = await getStaff()

  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your clinic preferences"
      />
      <SettingsClient
        tenant={tenantRecord}
        modules={tenant.modules}
        services={services as Array<{ id: string; name: string }>}
        postOpTemplates={postOpTemplates}
        staff={staff}
        currentUserId={session.user.id}
      />
    </>
  )
}
