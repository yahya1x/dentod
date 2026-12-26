import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { PackageForm } from '@/components/admin/package-form'

export const metadata: Metadata = { title: 'Edit Package' }

interface EditPackagePageProps {
  params: Promise<{ id: string }>
}

export default async function EditPackagePage({ params }: EditPackagePageProps) {
  const { id } = await params

  const [pkg, modules] = await Promise.all([
    prisma.package.findUnique({
      where: { id },
      include: { modules: true },
    }),
    prisma.module.findMany({
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
    }),
  ])

  if (!pkg) notFound()

  const initialData = {
    id: pkg.id,
    name: pkg.name,
    description: pkg.description ?? '',
    moduleKeys: pkg.modules.map((m) => m.moduleKey),
  }

  return <PackageForm modules={modules} initialData={initialData} />
}
