import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  getCategoryWithArticles,
  getCategoryNav,
  type ArticleSort,
} from '@/lib/help-center'
import { HelpSidebar } from '../../_components/help-sidebar'
import { ArticleSortSelect } from '../../_components/article-sort'

export const dynamic = 'force-dynamic'

const SORTS: ArticleSort[] = ['order', 'popularity', 'recent']

function parseSort(value: string | undefined): ArticleSort {
  return SORTS.includes(value as ArticleSort) ? (value as ArticleSort) : 'order'
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const data = await getCategoryWithArticles(slug)
  if (!data) return {}
  return {
    title: `${data.category.title} — Help Center`,
    description: data.category.description,
    alternates: { canonical: `/help/category/${slug}` },
  }
}

export default async function HelpCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ sort?: string; page?: string }>
}) {
  const { slug } = await params
  const { sort: sortParam, page: pageParam } = await searchParams
  const sort = parseSort(sortParam)
  const page = Math.max(1, Number(pageParam) || 1)

  const [data, navCategories] = await Promise.all([
    getCategoryWithArticles(slug, { sort, page }),
    getCategoryNav(),
  ])
  if (!data) notFound()

  const { category, articles, pagination } = data

  function pageHref(p: number) {
    const params = new URLSearchParams()
    if (sort !== 'order') params.set('sort', sort)
    if (p > 1) params.set('page', String(p))
    const qs = params.toString()
    return qs ? `/help/category/${slug}?${qs}` : `/help/category/${slug}`
  }

  return (
    <div className="px-5 py-10 md:px-8 md:py-14">
      <div className="mx-auto max-w-[1100px]">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-1.5 text-[13px] text-slate-400">
          <Link href="/help" className="hover:text-teal-700">
            Help Center
          </Link>
          <ChevronRight size={14} />
          <span className="text-slate-600">{category.title}</span>
        </nav>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Sidebar */}
          <aside className="hidden w-60 shrink-0 lg:block">
            <div className="sticky top-24">
              <HelpSidebar categories={navCategories} activeSlug={slug} />
            </div>
          </aside>

          {/* Main */}
          <main className="min-w-0 flex-1">
            <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-[26px] font-bold tracking-tight text-slate-900">
                  {category.title}
                </h1>
                <p className="mt-1 text-[14px] text-slate-500">
                  {category.description}
                </p>
              </div>
              {articles.length > 0 && <ArticleSortSelect value={sort} />}
            </div>

            {articles.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/60 bg-white p-12 text-center text-[14px] text-slate-400">
                No articles in this category yet.
              </div>
            ) : (
              <div className="space-y-3">
                {articles.map((article) => (
                  <Link
                    key={article.id}
                    href={`/help/article/${article.slug}`}
                    className="group block rounded-xl border border-slate-200/70 bg-white p-4 transition-all hover:border-teal-300 hover:shadow-sm"
                  >
                    <h2 className="text-[15px] font-semibold text-slate-900 transition-colors group-hover:text-teal-700">
                      {article.title}
                    </h2>
                    {article.description && (
                      <p className="mt-1 line-clamp-2 text-[13px] text-slate-500">
                        {article.description}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(
                  (p) => (
                    <Link
                      key={p}
                      href={pageHref(p)}
                      className={cn(
                        'flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-[13px] font-medium transition-colors',
                        p === pagination.page
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 text-slate-600 hover:border-teal-300 hover:text-teal-700',
                      )}
                    >
                      {p}
                    </Link>
                  ),
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
