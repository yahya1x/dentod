import type { Metadata } from 'next'
import { getAllPosts } from '@/lib/blog'
import { BlogCard } from '../components/blog-card'

export const metadata: Metadata = {
  title: 'DentoD Blog — Insights for Modern Dental Clinics',
  description:
    'Practical guides, comparisons, and insights to help dental clinic owners choose and get the most from their practice management software.',
}

export default function BlogPage() {
  const posts = getAllPosts()

  return (
    <div className="px-5 py-16 md:px-8 md:py-24">
      <div className="mx-auto max-w-[1200px]">
        {/* Header */}
        <div className="mb-12 text-center">
          <h1 className="text-[36px] font-bold tracking-tight text-slate-900 md:text-[48px]">
            Blog
          </h1>
          <p className="mt-3 text-[16px] text-slate-500">
            Insights and guides for modern dental clinics
          </p>
        </div>

        {posts.length === 0 ? (
          <p className="text-center text-slate-400 text-[15px]">No posts yet. Check back soon.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {posts.map((post) => (
              <BlogCard key={post.slug} post={post} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
