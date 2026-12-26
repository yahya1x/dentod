'use client'

import { useState } from 'react'
import { ThumbsUp, ThumbsDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { rateArticle } from '../actions'

export function ArticleFeedback({ slug }: { slug: string }) {
  const [submitted, setSubmitted] = useState<null | boolean>(null)
  const [loading, setLoading] = useState(false)

  async function rate(helpful: boolean) {
    if (submitted !== null || loading) return
    setLoading(true)
    const result = await rateArticle(slug, helpful)
    setLoading(false)
    if (!('error' in result)) setSubmitted(helpful)
  }

  if (submitted !== null) {
    return (
      <p className="text-[14px] text-slate-500">
        Thanks for your feedback!
      </p>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-[14px] font-medium text-slate-600">
        Was this article helpful?
      </span>
      <button
        onClick={() => rate(true)}
        disabled={loading}
        className={cn(
          'flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[13px] font-medium text-slate-600 transition-colors',
          'hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50',
        )}
      >
        <ThumbsUp size={15} />
        Yes
      </button>
      <button
        onClick={() => rate(false)}
        disabled={loading}
        className={cn(
          'flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[13px] font-medium text-slate-600 transition-colors',
          'hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50',
        )}
      >
        <ThumbsDown size={15} />
        No
      </button>
    </div>
  )
}
