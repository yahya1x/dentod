import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { PackagesClient } from './packages-client'

export const metadata: Metadata = { title: 'Packages' }

export default async function PackagesPage() {
  const raw = await prisma.package.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      _count: {
        select: {
          modules: true,
          tenants: true,
        },
      },
    },
  })

  const packages = raw.map((p) => ({
    ...p,
    price: p.price ? Number(p.price) : null,
    discountPrice: p.discountPrice ? Number(p.discountPrice) : null,
  }))

  return <PackagesClient packages={packages} />
}
