import type { MetadataRoute } from 'next'
import { getAllPosts } from '@/lib/blog'
import { solutions } from '@/data/solutions'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dentod.com'

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts()
  const now = new Date()

  const staticPages = [
    { url: BASE_URL, changeFrequency: 'weekly' as const, priority: 1.0 },
    { url: `${BASE_URL}/features`, changeFrequency: 'monthly' as const, priority: 0.9 },
    { url: `${BASE_URL}/solutions`, changeFrequency: 'monthly' as const, priority: 0.9 },
    { url: `${BASE_URL}/benefits`, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE_URL}/pricing`, changeFrequency: 'weekly' as const, priority: 0.9 },
    { url: `${BASE_URL}/compare`, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE_URL}/compare/opendental`, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE_URL}/compare/dentrix`, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE_URL}/compare/curve-dental`, changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: `${BASE_URL}/blog`, changeFrequency: 'weekly' as const, priority: 0.7 },
    { url: `${BASE_URL}/faq`, changeFrequency: 'monthly' as const, priority: 0.6 },
    { url: `${BASE_URL}/about`, changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: `${BASE_URL}/contact`, changeFrequency: 'monthly' as const, priority: 0.6 },
    { url: `${BASE_URL}/privacy`, changeFrequency: 'yearly' as const, priority: 0.3 },
    { url: `${BASE_URL}/terms`, changeFrequency: 'yearly' as const, priority: 0.3 },
  ]

  const solutionPages = solutions.map((solution) => ({
    url: `${BASE_URL}/solutions/${solution.slug}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }))

  const blogPages = posts.map((post) => ({
    url: `${BASE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))

  return [...staticPages, ...solutionPages, ...blogPages]
}
