'use client'

import { useRouter, usePathname } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { ArticleSort } from '@/lib/help-center'

const SORT_LABELS: Record<ArticleSort, string> = {
  order: 'Default order',
  popularity: 'Most popular',
  recent: 'Most recent',
}

export function ArticleSortSelect({ value }: { value: ArticleSort }) {
  const router = useRouter()
  const pathname = usePathname()

  function onChange(next: ArticleSort | null) {
    const params = new URLSearchParams()
    if (next && next !== 'order') params.set('sort', next)
    const qs = params.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname)
  }

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Sort by">
          {(v) => SORT_LABELS[v as ArticleSort] ?? 'Sort by'}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="order">Default order</SelectItem>
        <SelectItem value="popularity">Most popular</SelectItem>
        <SelectItem value="recent">Most recent</SelectItem>
      </SelectContent>
    </Select>
  )
}
