import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/db'
import { ComparisonTable } from '../../components/comparison-table'
import { FaqSection } from '../../components/faq-section'
import { opendental } from '@/data/comparisons/opendental'
import { dentrix } from '@/data/comparisons/dentrix'
import { curveDental } from '@/data/comparisons/curve-dental'
import type { CompetitorData } from '@/data/comparisons/types'
import type { Metadata } from 'next'

const competitors: Record<string, CompetitorData> = {
  opendental,
  dentrix,
  'curve-dental': curveDental,
}

export function generateStaticParams() {
  return Object.keys(competitors).map((slug) => ({ competitor: slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ competitor: string }>
}): Promise<Metadata> {
  const { competitor: slug } = await params
  const data = competitors[slug]
  if (!data) return {}
  return {
    title: `DentoD vs ${data.name} — ${new Date().getFullYear()} Comparison`,
    description: data.tagline,
  }
}

export default async function CompetitorPage({
  params,
}: {
  params: Promise<{ competitor: string }>
}) {
  const { competitor: slug } = await params
  const data = competitors[slug]
  if (!data) notFound()

  // Fetch DentoD packages for dynamic pricing section
  const packages = await prisma.package.findMany({
    orderBy: { sortOrder: 'asc' },
    select: { name: true, price: true, billingPeriod: true },
  })

  const cheapest = packages[0]
  const dentodStartingPrice = cheapest
    ? `$${Number(cheapest.price).toFixed(0)}/${cheapest.billingPeriod === 'monthly' ? 'month' : cheapest.billingPeriod}`
    : '$29/month'

  // JSON-LD for FAQPage
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: data.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  }

  return (
    <>
      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Hero */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            DentoD vs {data.name}
          </h1>
          <p className="mt-4 text-[16px] text-slate-500 leading-relaxed">{data.tagline}</p>
        </div>

        {/* Quick Verdict */}
        <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-teal-100 bg-teal-50/50 p-6">
          <p className="text-[13px] font-semibold uppercase tracking-widest text-teal-500 mb-3">
            Quick Verdict
          </p>
          <ul className="space-y-2.5">
            {data.verdict.map((point, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 text-teal-500 font-bold text-[15px]">✓</span>
                <span className="text-[14px] text-slate-700 leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Feature Comparison */}
      <section className="mx-auto max-w-[1200px] px-5 pb-16 md:px-8">
        <h2 className="text-xl font-bold text-slate-900 mb-6">Feature Comparison</h2>
        <ComparisonTable data={data} />
      </section>

      {/* Key Differences */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8">
        <h2 className="text-xl font-bold text-slate-900 mb-6">
          Key Differences: DentoD vs {data.name}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {data.differences.map((diff, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/60 bg-white p-5"
              style={{ boxShadow: '0 1px 6px 0 rgba(0,0,0,0.05)' }}
            >
              <h3 className="text-[15px] font-semibold text-slate-800 mb-2">{diff.title}</h3>
              <p className="text-[14px] text-slate-500 leading-relaxed">{diff.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Comparison */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8">
        <h2 className="text-xl font-bold text-slate-900 mb-6">Pricing Comparison</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {/* DentoD */}
          <div
            className="rounded-2xl border border-teal-200/60 bg-teal-50/40 p-6"
            style={{ boxShadow: '0 1px 6px 0 rgba(20,184,166,0.08)' }}
          >
            <p className="text-[13px] font-semibold uppercase tracking-widest text-teal-500 mb-2">
              DentoD
            </p>
            <p className="text-2xl font-bold text-slate-900 mb-1">
              Starting at {dentodStartingPrice}
            </p>
            <p className="text-[14px] text-slate-500 leading-relaxed">
              All core features included. No annual contract. No add-on fees. Cancel any time.
            </p>
            {packages.length > 1 && (
              <p className="mt-3 text-[13px] text-teal-600 font-medium">
                {packages.length} plans available —{' '}
                <Link href="/pricing" className="underline hover:text-teal-700">
                  see full pricing
                </Link>
              </p>
            )}
          </div>

          {/* Competitor */}
          <div
            className="rounded-2xl border border-slate-200/60 bg-white p-6"
            style={{ boxShadow: '0 1px 6px 0 rgba(0,0,0,0.05)' }}
          >
            <p className="text-[13px] font-semibold uppercase tracking-widest text-slate-400 mb-2">
              {data.name}
            </p>
            <p className="text-[14px] text-slate-700 font-semibold mb-1">Complex pricing</p>
            <p className="text-[14px] text-slate-500 leading-relaxed">{data.competitorPricing}</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <FaqSection faqs={data.faqs} />

      {/* Migration CTA */}
      <section className="px-5 py-16 md:px-8 md:py-24">
        <div
          className="relative mx-auto max-w-[1200px] overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 to-teal-700 px-8 py-12 text-center md:py-16"
          style={{ boxShadow: '0 4px 16px -2px rgba(20,184,166,0.3)' }}
        >
          {/* Decorative circles */}
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-white/5" />

          <div className="relative z-10 space-y-5">
            <h2 className="text-2xl font-bold text-white md:text-3xl">
              Switch from {data.name} in 5 Minutes
            </h2>
            <p className="mx-auto max-w-xl text-[15px] text-teal-200 leading-relaxed">
              Sign up, brand your portal, and invite your team — no server setup, no IT call, no
              annual contract required.
            </p>
            <a
              href="https://calendar.app.google/QEHxdXGx6biwX8gz9"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-xl bg-white px-6 py-3 text-[14px] font-semibold text-teal-600 transition-all hover:bg-teal-50 hover:shadow-lg"
            >
              Book a Demo
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
