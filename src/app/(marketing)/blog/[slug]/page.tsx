import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getAllPosts, getPostBySlug } from '@/lib/blog'
import { CtaBanner } from '../../components/cta-banner'

export async function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) return {}
  return {
    title: `${post.title} | DentoD Blog`,
    description: post.description,
  }
}

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) notFound()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: {
      '@type': 'Organization',
      name: post.author,
    },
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

      <div className="px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-[760px]">
          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-5">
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

          {/* Title */}
          <h1 className="text-[30px] md:text-[40px] font-bold tracking-tight text-slate-900 leading-tight mb-5">
            {post.title}
          </h1>

          {/* Meta row */}
          <div className="flex items-center gap-3 text-[13px] text-slate-400 mb-10 pb-8 border-b border-slate-100">
            <span>{post.author}</span>
            <span className="w-1 h-1 rounded-full bg-slate-300" />
            <span>{formatDate(post.date)}</span>
            <span className="w-1 h-1 rounded-full bg-slate-300" />
            <span>{post.readingTime} min read</span>
          </div>

          {/* Prose content */}
          <div
            className="prose-content text-slate-700"
            dangerouslySetInnerHTML={{ __html: post.html }}
            style={
              {
                '--prose-h2': '1.5rem',
                '--prose-h3': '1.25rem',
              } as React.CSSProperties
            }
          />
        </div>
      </div>

      {/* Prose styles injected via style tag */}
      <style>{`
        .prose-content h2 {
          font-size: 1.5rem;
          font-weight: 700;
          color: #0f172a;
          margin-top: 2.5rem;
          margin-bottom: 0.75rem;
          line-height: 1.3;
        }
        .prose-content h3 {
          font-size: 1.2rem;
          font-weight: 600;
          color: #1e293b;
          margin-top: 2rem;
          margin-bottom: 0.5rem;
          line-height: 1.4;
        }
        .prose-content p {
          font-size: 1rem;
          line-height: 1.8;
          margin-bottom: 1.25rem;
          color: #475569;
        }
        .prose-content ul,
        .prose-content ol {
          padding-left: 1.5rem;
          margin-bottom: 1.25rem;
        }
        .prose-content ul {
          list-style-type: disc;
        }
        .prose-content ol {
          list-style-type: decimal;
        }
        .prose-content li {
          font-size: 1rem;
          line-height: 1.75;
          color: #475569;
          margin-bottom: 0.25rem;
        }
        .prose-content a {
          color: #0d9488;
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .prose-content a:hover {
          color: #0f766e;
        }
        .prose-content blockquote {
          border-left: 3px solid #99f6e4;
          padding-left: 1rem;
          color: #64748b;
          font-style: italic;
          margin: 1.5rem 0;
        }
        .prose-content code {
          background: #f1f5f9;
          color: #0f172a;
          font-size: 0.875rem;
          padding: 0.125rem 0.375rem;
          border-radius: 0.25rem;
        }
        .prose-content pre {
          background: #f1f5f9;
          padding: 1rem;
          border-radius: 0.5rem;
          overflow-x: auto;
          margin-bottom: 1.25rem;
        }
        .prose-content pre code {
          background: none;
          padding: 0;
        }
        .prose-content table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 1.5rem;
          font-size: 0.9rem;
        }
        .prose-content th {
          text-align: left;
          font-weight: 600;
          color: #1e293b;
          padding: 0.5rem 0.75rem;
          border-bottom: 2px solid #e2e8f0;
        }
        .prose-content td {
          padding: 0.5rem 0.75rem;
          border-bottom: 1px solid #f1f5f9;
          color: #475569;
        }
        .prose-content tr:hover td {
          background: #f8fafc;
        }
        .prose-content strong {
          font-weight: 600;
          color: #1e293b;
        }
        .prose-content hr {
          border: none;
          border-top: 1px solid #e2e8f0;
          margin: 2rem 0;
        }
      `}</style>

      <CtaBanner />
    </>
  )
}
