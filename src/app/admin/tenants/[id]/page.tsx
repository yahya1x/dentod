import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { TenantDetail } from '@/components/admin/tenant-detail'

export const metadata: Metadata = { title: 'Tenant Details' }

interface TenantPageProps {
  params: Promise<{ id: string }>
}

export default async function TenantPage({ params }: TenantPageProps) {
  const { id } = await params

  const [tenant, packages] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id },
      include: {
        package: {
          include: {
            modules: {
              include: {
                module: {
                  select: { name: true, key: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.package.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  ])

  if (!tenant) {
    notFound()
  }

  const serializedTenant = {
    ...tenant,
    package: tenant.package
      ? {
          ...tenant.package,
          price: tenant.package.price ? Number(tenant.package.price) : null,
          discountPrice: tenant.package.discountPrice ? Number(tenant.package.discountPrice) : null,
        }
      : null,
  }

  // Derive schema name from subdomain (same convention as provisioning)
  const schemaName = `tenant_${tenant.subdomain.replace(/-/g, '_')}`
  const safeSchema = /^[a-z0-9_]+$/.test(schemaName) ? schemaName : null

  let stats = { users: 0, patients: 0, appointments: 0 }

  if (safeSchema) {
    try {
      const [usersRes, patientsRes, apptRes] = await Promise.all([
        prisma.$queryRawUnsafe<{ count: bigint }[]>(
          `SELECT COUNT(*)::bigint AS count FROM "${safeSchema}".users`
        ),
        prisma.$queryRawUnsafe<{ count: bigint }[]>(
          `SELECT COUNT(*)::bigint AS count FROM "${safeSchema}".patients`
        ),
        prisma.$queryRawUnsafe<{ count: bigint }[]>(
          `SELECT COUNT(*)::bigint AS count FROM "${safeSchema}".appointments`
        ),
      ])
      stats = {
        users: Number(usersRes[0]?.count ?? 0),
        patients: Number(patientsRes[0]?.count ?? 0),
        appointments: Number(apptRes[0]?.count ?? 0),
      }
    } catch {
      // Schema may not exist yet or tables missing — leave zeros
    }
  }

  return (
    <TenantDetail
      tenant={serializedTenant as typeof tenant}
      stats={stats}
      packages={packages}
    />
  )
}
