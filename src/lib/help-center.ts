import 'server-only'
import { prisma } from '@/lib/db'

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

/** Strip HTML tags to a plain-text excerpt for cards, search, and SEO meta. */
export function htmlToExcerpt(html: string, maxLength = 160): string {
  const text = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).replace(/\s+\S*$/, '') + '…'
}

export type ArticleSort = 'order' | 'popularity' | 'recent'

// --- Public read helpers ---------------------------------------------------

/** Active categories with their published-article counts, for the landing grid. */
export async function getCategoriesWithCounts() {
  const categories = await prisma.helpCategory.findMany({
    where: { isActive: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    select: {
      id: true,
      title: true,
      description: true,
      slug: true,
      icon: true,
      color: true,
      _count: { select: { articles: { where: { isPublished: true } } } },
    },
  })
  return categories.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    slug: c.slug,
    icon: c.icon,
    color: c.color,
    articleCount: c._count.articles,
  }))
}

export type HelpCategoryCard = Awaited<
  ReturnType<typeof getCategoriesWithCounts>
>[number]

/** Lightweight category list for the sidebar navigation. */
export async function getCategoryNav() {
  return prisma.helpCategory.findMany({
    where: { isActive: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, title: true, slug: true },
  })
}

export type HelpNavCategory = Awaited<ReturnType<typeof getCategoryNav>>[number]

const PAGE_SIZE = 10

/** A single category by slug, with a page of its published articles. */
export async function getCategoryWithArticles(
  slug: string,
  opts: { sort?: ArticleSort; page?: number } = {},
) {
  const category = await prisma.helpCategory.findFirst({
    where: { slug, isActive: true },
  })
  if (!category) return null

  const page = Math.max(1, opts.page ?? 1)
  const sort = opts.sort ?? 'order'

  const orderBy =
    sort === 'popularity'
      ? [{ views: 'desc' as const }, { createdAt: 'desc' as const }]
      : sort === 'recent'
        ? [{ createdAt: 'desc' as const }]
        : [{ order: 'asc' as const }, { createdAt: 'asc' as const }]

  const where = { categoryId: category.id, isPublished: true }

  const [articles, total] = await Promise.all([
    prisma.helpArticle.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { id: true, title: true, slug: true, description: true },
    }),
    prisma.helpArticle.count({ where }),
  ])

  return {
    category,
    articles,
    pagination: {
      page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      total,
    },
  }
}

/** A single published article by slug, with its category. Increments views. */
export async function getArticleBySlug(slug: string) {
  const article = await prisma.helpArticle.findFirst({
    where: { slug, isPublished: true },
    include: { category: { select: { title: true, slug: true } } },
  })
  if (!article) return null

  // Fire-and-forget view increment — never block the render on it.
  prisma.helpArticle
    .update({ where: { id: article.id }, data: { views: { increment: 1 } } })
    .catch(() => {})

  return article
}

/** Most-viewed published articles, for the landing "Popular" section. */
export async function getPopularArticles(limit = 6) {
  return prisma.helpArticle.findMany({
    where: { isPublished: true },
    orderBy: { views: 'desc' },
    take: limit,
    select: {
      id: true,
      title: true,
      slug: true,
      category: { select: { title: true } },
    },
  })
}

export type PopularArticle = Awaited<
  ReturnType<typeof getPopularArticles>
>[number]
