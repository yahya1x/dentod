'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, BookOpen } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { getHelpIcon, getColorTheme, type HelpCategoryCardLike } from './shared'
import type { PopularArticle } from '@/lib/help-center'

interface HelpLandingProps {
  categories: HelpCategoryCardLike[]
  popular: PopularArticle[]
}

export function HelpLanding({ categories, popular }: HelpLandingProps) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return categories
    return categories.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q),
    )
  }, [categories, query])

  return (
    <div className="px-5 py-16 md:px-8 md:py-20">
      <div className="mx-auto max-w-[1100px]">
        {/* Hero + search */}
        <div className="mb-12 text-center">
          <h1 className="text-[32px] font-bold tracking-tight text-slate-900 md:text-[44px]">
            How can we help?
          </h1>
          <p className="mt-3 text-[16px] text-slate-500">
            Search our guides or browse a category below.
          </p>
          <div className="relative mx-auto mt-7 max-w-xl">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={20}
            />
            <Input
              type="text"
              placeholder="Search help articles..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-13 rounded-xl border-2 border-slate-200 pl-12 text-[15px] focus-visible:border-teal-500"
            />
          </div>
          {query && (
            <p className="mt-3 text-[13px] text-slate-400">
              {filtered.length > 0
                ? `Found ${filtered.length} categor${filtered.length === 1 ? 'y' : 'ies'}`
                : 'No matching categories'}
            </p>
          )}
        </div>

        {/* Categories grid */}
        {categories.length === 0 ? (
          <p className="text-center text-[15px] text-slate-400">
            No help categories yet. Check back soon.
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-center text-[15px] text-slate-400">
            Nothing matched your search.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((category) => {
              const Icon = getHelpIcon(category.icon)
              const theme = getColorTheme(category.color)
              return (
                <Link
                  key={category.id}
                  href={`/help/category/${category.slug}`}
                  className="group rounded-2xl border border-slate-200/70 bg-white p-6 transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
                  style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
                >
                  <div
                    className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${theme.bg} transition-transform group-hover:scale-105`}
                  >
                    <Icon className={theme.text} size={24} strokeWidth={1.8} />
                  </div>
                  <h2 className="text-[16px] font-semibold text-slate-900 transition-colors group-hover:text-teal-700">
                    {category.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-[14px] text-slate-500">
                    {category.description}
                  </p>
                  <div className="mt-4 flex items-center gap-1.5 text-[12px] font-medium text-slate-400">
                    <BookOpen size={14} />
                    {category.articleCount} article
                    {category.articleCount === 1 ? '' : 's'}
                  </div>
                </Link>
              )
            })}
          </div>
        )}

        {/* Popular articles */}
        {!query && popular.length > 0 && (
          <div className="mt-16">
            <h2 className="mb-5 text-[20px] font-bold tracking-tight text-slate-900">
              Popular articles
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {popular.map((article) => (
                <Link
                  key={article.id}
                  href={`/help/article/${article.slug}`}
                  className="group block rounded-xl border border-slate-200/70 bg-white p-4 transition-all hover:border-teal-300 hover:shadow-sm"
                >
                  <h3 className="line-clamp-2 text-[14px] font-semibold text-slate-900 transition-colors group-hover:text-teal-700">
                    {article.title}
                  </h3>
                  <p className="mt-1 text-[12px] text-slate-400">
                    {article.category.title}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
