import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { TenantWizard } from '@/components/admin/tenant-wizard'

export const metadata: Metadata = { title: 'New Tenant' }

export default async function NewTenantPage() {
  const packages = await prisma.package.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: { modules: true },
      },
      modules: {
        include: {
          module: {
            select: { name: true },
          },
        },
      },
    },
  })

  const packagesWithModules = packages.map((pkg) => ({
    id: pkg.id,
    name: pkg.name,
    moduleCount: pkg._count.modules,
    moduleNames: pkg.modules.map((pm) => pm.module.name),
  }))

  return <TenantWizard packages={packagesWithModules} />
}
