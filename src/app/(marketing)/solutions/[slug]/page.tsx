import type { Metadata } from 'next'
import { createElement } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import * as LucideIcons from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { solutions, getSolution } from '@/data/solutions'
import { FaqSection } from '../../components/faq-section'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dentod.com'

/** Resolve a Lucide icon by name and render it without creating a component during render. */
function SolutionGlyph({ name, className }: { name: string; className?: string }) {
  const glyph = (LucideIcons as unknown as Record<string, LucideIcon>)[name] ?? LucideIcons.Circle
  return createElement(glyph, { className, strokeWidth: 1.75 })
}

export function generateStaticParams() {
  return solutions.map((s) => ({ slug: s.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const solution = getSolution(slug)
  if (!solution) return {}
  return {
    title: solution.metaTitle,
    description: solution.metaDescription,
    alternates: { canonical: `${BASE_URL}/solutions/${solution.slug}` },
  }
}

export default async function SolutionPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const solution = getSolution(slug)
  if (!solution) notFound()

  const related = solutions.filter((s) => s.slug !== solution.slug).slice(0, 3)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: solution.metaTitle,
    description: solution.metaDescription,
    serviceType: solution.name,
    provider: {
      '@type': 'Organization',
      name: 'DentoD',
      url: BASE_URL,
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <Link
            href="/solutions"
            className="text-[13px] font-medium text-teal-600 hover:underline"
          >
            ← All Solutions
          </Link>
          <div className="mx-auto mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50">
            <SolutionGlyph name={solution.iconName} className="h-7 w-7 text-teal-600" />
          </div>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            {solution.heading}
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-slate-500">{solution.tagline}</p>
        </div>

        <div className="mx-auto mt-8 max-w-2xl">
          <p className="text-[15px] leading-relaxed text-slate-600">{solution.intro}</p>
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-[1200px] px-5 pb-8 md:px-8">
        <h2 className="mb-6 text-xl font-bold text-slate-900">Why It Matters</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {solution.benefits.map((benefit) => (
            <div
              key={benefit.title}
              className="rounded-2xl border border-slate-200/60 bg-white p-5"
              style={{ boxShadow: '0 1px 6px 0 rgba(0,0,0,0.05)' }}
            >
              <h3 className="mb-2 text-[15px] font-semibold text-slate-800">{benefit.title}</h3>
              <p className="text-[14px] leading-relaxed text-slate-500">{benefit.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Capabilities checklist */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8">
        <div className="mx-auto max-w-2xl rounded-2xl border border-teal-100 bg-teal-50/50 p-6 md:p-8">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-widest text-teal-500">
            What You Get
          </p>
          <ul className="space-y-3">
            {solution.capabilities.map((capability, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 text-[15px] font-bold text-teal-500">✓</span>
                <span className="text-[14px] leading-relaxed text-slate-700">{capability}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/features"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-teal-700"
            >
              See All Features →
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-[14px] font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              View Pricing
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <FaqSection faqs={solution.faqs} />

      {/* Related solutions */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8">
        <h2 className="mb-6 text-xl font-bold text-slate-900">Explore More Solutions</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {related.map((item) => {
            return (
              <Link
                key={item.slug}
                href={`/solutions/${item.slug}`}
                className="group flex flex-col gap-2 rounded-2xl border border-slate-200/60 bg-white p-5 shadow-sm transition-all hover:border-teal-200 hover:shadow-md"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50">
                  <SolutionGlyph name={item.iconName} className="h-4.5 w-4.5 text-teal-600" />
                </div>
                <span className="text-[15px] font-semibold text-slate-800">{item.name}</span>
                <span className="flex-1 text-[13px] leading-relaxed text-slate-500">
                  {item.tagline}
                </span>
                <span className="mt-1 text-[13px] font-medium text-teal-600 group-hover:underline">
                  Learn more →
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Migration CTA */}
      <section className="px-5 py-16 md:px-8 md:py-24">
        <div
          className="relative mx-auto max-w-[1200px] overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 to-teal-700 px-8 py-12 text-center md:py-16"
          style={{ boxShadow: '0 4px 16px -2px rgba(20,184,166,0.3)' }}
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-white/5" />

          <div className="relative z-10 space-y-5">
            <h2 className="text-2xl font-bold text-white md:text-3xl">
              Ready to modernize your clinic?
            </h2>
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
