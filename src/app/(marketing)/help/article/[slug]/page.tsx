import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { getArticleBySlug, getCategoryNav } from '@/lib/help-center'
import { ProseStyles } from '@/components/help/prose-styles'
import { HelpSidebar } from '../../_components/help-sidebar'
import { ArticleFeedback } from '../../_components/article-feedback'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const article = await getArticleBySlug(slug)
  if (!article) return {}
  return {
    title: `${article.title} — Help Center`,
    description: article.description,
    keywords: article.tags,
    alternates: { canonical: `/help/article/${slug}` },
  }
}

export default async function HelpArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const article = await getArticleBySlug(slug)
  if (!article) notFound()

  const navCategories = await getCategoryNav()
  const contentHtml = article.content

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    datePublished: article.createdAt.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    publisher: {
      '@type': 'Organization',
      name: 'DentoD',
      url: 'https://dentod.com',
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProseStyles />

      <div className="px-5 py-10 md:px-8 md:py-14">
        <div className="mx-auto max-w-[1100px]">
          {/* Breadcrumb */}
          <nav className="mb-6 flex items-center gap-1.5 text-[13px] text-slate-400">
            <Link href="/help" className="hover:text-teal-700">
              Help Center
            </Link>
            <ChevronRight size={14} />
            <Link
              href={`/help/category/${article.category.slug}`}
              className="hover:text-teal-700"
            >
              {article.category.title}
            </Link>
            <ChevronRight size={14} />
            <span className="truncate text-slate-600">{article.title}</span>
          </nav>

          <div className="flex flex-col gap-8 lg:flex-row">
            {/* Sidebar */}
            <aside className="hidden w-60 shrink-0 lg:block">
              <div className="sticky top-24">
                <HelpSidebar
                  categories={navCategories}
                  activeSlug={article.category.slug}
                />
              </div>
            </aside>

            {/* Article */}
            <main className="min-w-0 flex-1">
              <article>
                <h1 className="mb-6 text-[28px] font-bold leading-tight tracking-tight text-slate-900 md:text-[34px]">
                  {article.title}
                </h1>
                <div
                  className="prose-content text-slate-700"
                  dangerouslySetInnerHTML={{ __html: contentHtml }}
                />
              </article>

              {article.tags.length > 0 && (
                <div className="mt-10 flex flex-wrap gap-1.5">
                  {article.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-10 border-t border-slate-100 pt-6">
                <ArticleFeedback slug={article.slug} />
              </div>
            </main>
          </div>
        </div>
      </div>
    </>
  )
}
