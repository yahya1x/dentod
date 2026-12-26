import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { HelpTabs } from '../help-tabs'
import { CategoriesClient } from './categories-client'

export const metadata: Metadata = { title: 'Help Center — Categories' }

export default async function HelpCategoriesPage() {
  const categories = await prisma.helpCategory.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    include: { _count: { select: { articles: true } } },
  })

  const data = categories.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    slug: c.slug,
    icon: c.icon,
    color: c.color,
    order: c.order,
    isActive: c.isActive,
    articleCount: c._count.articles,
  }))

  return (
    <div>
      <HelpTabs />
      <CategoriesClient categories={data} />
    </div>
  )
}
