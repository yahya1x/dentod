import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { TenantsClient } from './tenants-client'

export const metadata: Metadata = { title: 'Tenants' }

export default async function TenantsPage() {
  const [tenants, packages] = await Promise.all([
    prisma.tenant.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        package: {
          select: { id: true, name: true },
        },
      },
    }),
    prisma.package.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  ])

  return <TenantsClient tenants={tenants} packages={packages} />
}
