import type { Metadata } from 'next'
import { getCategoriesWithCounts, getPopularArticles } from '@/lib/help-center'
import { HelpLanding } from './_components/help-landing'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Help Center — Guides & Support',
  description:
    'Browse guides, tutorials, and answers for DentoD. Find help with appointments, billing, patient records, and getting your clinic set up.',
  alternates: { canonical: '/help' },
}

export default async function HelpCenterPage() {
  const [categories, popular] = await Promise.all([
    getCategoriesWithCounts(),
    getPopularArticles(6),
  ])

  return <HelpLanding categories={categories} popular={popular} />
}
