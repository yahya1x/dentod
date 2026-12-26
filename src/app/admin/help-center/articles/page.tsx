import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { HelpTabs } from '../help-tabs'
import { ArticlesClient } from './articles-client'

export const metadata: Metadata = { title: 'Help Center — Articles' }

export default async function HelpArticlesPage() {
  const [articles, categories] = await Promise.all([
    prisma.helpArticle.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
      include: { category: { select: { id: true, title: true } } },
    }),
    prisma.helpCategory.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, title: true },
    }),
  ])

  const data = articles.map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    description: a.description,
    content: a.content,
    categoryId: a.categoryId,
    categoryTitle: a.category.title,
    order: a.order,
    isPublished: a.isPublished,
    views: a.views,
    tags: a.tags,
  }))

  return (
    <div>
      <HelpTabs />
      <ArticlesClient articles={data} categories={categories} />
    </div>
  )
}
