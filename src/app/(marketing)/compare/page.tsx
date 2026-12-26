import Link from 'next/link'
import type { Metadata } from 'next'
import { MultiComparisonTable } from '../components/comparison-table'
import { CtaBanner } from '../components/cta-banner'
import { opendental } from '@/data/comparisons/opendental'
import { dentrix } from '@/data/comparisons/dentrix'
import { curveDental } from '@/data/comparisons/curve-dental'

export const metadata: Metadata = {
  title: 'Best Dental Practice Management Software 2026',
  description:
    'Compare DentoD against OpenDental, Dentrix, and Curve Dental. See why thousands of dental clinics choose DentoD for modern, cloud-native practice management.',
}

const competitors = [opendental, dentrix, curveDental]

const INDIVIDUAL_COMPARISONS = [
  {
    slug: 'opendental',
    name: 'OpenDental',
    summary: 'Cloud-native vs. desktop server. No IT setup required.',
  },
  {
    slug: 'dentrix',
    name: 'Dentrix',
    summary: 'No contracts, no add-on fees — everything included from day one.',
  },
  {
    slug: 'curve-dental',
    name: 'Curve Dental',
    summary: 'Full white-label branding at a fraction of the cost.',
  },
]

export default function ComparePage() {
  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            Best Dental Practice Management Software 2026
          </h1>
          <p className="mt-4 text-[16px] text-slate-500 leading-relaxed">
            Choosing practice management software is one of the most important decisions a dental
            clinic makes. We compared DentoD against the three most widely used platforms —
            OpenDental, Dentrix, and Curve Dental — across infrastructure, patient experience,
            clinical tools, and pricing. Here is why modern clinics are switching to DentoD.
          </p>
        </div>
      </section>

      {/* Multi-competitor table */}
      <section className="mx-auto max-w-[1200px] px-5 pb-10 md:px-8">
        <MultiComparisonTable competitors={competitors} />
      </section>

      {/* Links to individual comparisons */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8">
        <h2 className="text-xl font-bold text-slate-900 mb-6">Deep-Dive Comparisons</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {INDIVIDUAL_COMPARISONS.map((item) => (
            <Link
              key={item.slug}
              href={`/compare/${item.slug}`}
              className="group flex flex-col gap-2 rounded-2xl border border-slate-200/60 bg-white p-5 shadow-sm transition-all hover:shadow-md hover:border-teal-200"
            >
              <span className="text-[15px] font-semibold text-slate-800">
                DentoD vs {item.name}
              </span>
              <span className="text-[13px] text-slate-500 leading-relaxed flex-1">
                {item.summary}
              </span>
              <span className="text-[13px] font-medium text-teal-600 group-hover:underline mt-1">
                Read full comparison →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <CtaBanner />
    </>
  )
}
