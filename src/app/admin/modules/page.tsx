import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { ModulesClient } from './modules-client'

export const metadata: Metadata = { title: 'Modules' }

export default async function ModulesPage() {
  const modules = await prisma.module.findMany({
    orderBy: { sortOrder: 'asc' },
  })

  return <ModulesClient modules={modules} />
}
