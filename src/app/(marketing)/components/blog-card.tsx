import Link from 'next/link'
import type { BlogPost } from '@/lib/blog'

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

function estimateReadingTime(content: string) {
  const words = content.split(/\s+/).length
  return Math.max(1, Math.ceil(words / 200))
}

export function BlogCard({ post }: { post: BlogPost }) {
  const readingTime = estimateReadingTime(post.content)

  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group block bg-white rounded-2xl p-5 border border-slate-200/60 hover:border-slate-300/80 transition-all"
      style={{ boxShadow: '0 1px 6px -1px rgba(15,23,42,0.06), 0 2px 8px -2px rgba(15,23,42,0.04)' }}
    >
      {post.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="bg-teal-50 text-teal-600 text-[11px] font-medium rounded-full px-2.5 py-0.5"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <h3 className="text-[16px] font-semibold text-slate-900 group-hover:text-teal-600 transition-colors leading-snug mb-2">
        {post.title}
      </h3>

      <p className="text-[14px] text-slate-500 line-clamp-2 leading-relaxed mb-4">
        {post.description}
      </p>

      <div className="flex items-center gap-3 text-[13px] text-slate-400">
        <span>{formatDate(post.date)}</span>
        <span className="w-1 h-1 rounded-full bg-slate-300" />
        <span>{readingTime} min read</span>
      </div>
    </Link>
  )
}
