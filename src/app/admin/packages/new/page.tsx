import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { PackageForm } from '@/components/admin/package-form'

export const metadata: Metadata = { title: 'New Package' }

export default async function NewPackagePage() {
  const modules = await prisma.module.findMany({
    orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
  })

  return <PackageForm modules={modules} />
}
