'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { HelpNavCategoryLike } from './shared'

interface HelpSidebarProps {
  categories: HelpNavCategoryLike[]
  activeSlug?: string
}

export function HelpSidebar({ categories, activeSlug }: HelpSidebarProps) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return categories
    return categories.filter((c) => c.title.toLowerCase().includes(q))
  }, [categories, query])

  return (
    <div className="space-y-5">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          size={16}
        />
        <Input
          type="text"
          placeholder="Search categories..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-9 pl-9 text-[13px]"
        />
      </div>

      <nav className="space-y-0.5">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
          Categories
        </p>
        {filtered.map((category) => {
          const isActive = category.slug === activeSlug
          return (
            <Link
              key={category.id}
              href={`/help/category/${category.slug}`}
              className={cn(
                'block rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                isActive
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-teal-700',
              )}
            >
              {category.title}
            </Link>
          )
        })}
        {filtered.length === 0 && (
          <p className="px-3 py-2 text-[13px] text-slate-400">No matches</p>
        )}
      </nav>
    </div>
  )
}
