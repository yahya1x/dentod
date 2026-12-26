import type { Metadata } from 'next'
import Link from 'next/link'
import { CtaBanner } from '../components/cta-banner'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dentod.com'

export const metadata: Metadata = {
  title: 'About DentoD — Modern Dental Software by DataZoro',
  description:
    'DentoD is modern, cloud-based dental practice management software, owned and operated by DataZoro. Learn about our mission to modernize dental clinics.',
}

const stats = [
  { label: 'Cloud-native', value: '100%' },
  { label: 'To go live', value: '5 min' },
  { label: 'Patient journey covered', value: 'End to end' },
]

export default function AboutPage() {
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'DentoD',
    url: BASE_URL,
    description:
      'Modern, cloud-based dental practice management software with branded portals, online booking, charting, and billing.',
    parentOrganization: {
      '@type': 'Organization',
      name: 'DataZoro',
      url: 'https://www.datazoro.com/',
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />

      {/* Hero */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            About DentoD
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-slate-500">
            DentoD is modern, cloud-based dental practice management software built to remove the
            cost, complexity, and IT overhead that hold clinics back. Our mission is simple: let
            dentists spend less time on technology and more time with patients.
          </p>
        </div>

        {/* Stats */}
        <div className="mx-auto mt-12 grid max-w-2xl grid-cols-3 gap-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200/60 bg-white p-5 text-center"
              style={{ boxShadow: '0 1px 6px 0 rgba(0,0,0,0.05)' }}
            >
              <p className="text-2xl font-bold text-teal-600">{stat.value}</p>
              <p className="mt-1 text-[13px] text-slate-500">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Story */}
      <section className="mx-auto max-w-[760px] px-5 pb-8 md:px-8">
        <div className="space-y-8 text-[15px] leading-relaxed text-slate-600">
          <div>
            <h2 className="mb-3 text-xl font-bold text-slate-900">Why We Built DentoD</h2>
            <p>
              For decades, dental software meant a server in a back room, a workstation tied to it,
              and an IT contractor on call. We thought clinics deserved better. DentoD was built
              cloud-first so that going live takes minutes, updates and backups happen
              automatically, and your practice is accessible from anywhere — with your brand front
              and center at every patient touchpoint.
            </p>
          </div>

          <div>
            <h2 className="mb-3 text-xl font-bold text-slate-900">What We Believe</h2>
            <p>
              Software should adapt to your clinic, not the other way around. From{' '}
              <Link href="/solutions/online-booking" className="font-medium text-teal-600 hover:underline">
                online booking
              </Link>{' '}
              to a fully branded{' '}
              <Link href="/solutions/patient-portal" className="font-medium text-teal-600 hover:underline">
                patient portal
              </Link>
              ,{' '}
              <Link href="/solutions/dental-charting" className="font-medium text-teal-600 hover:underline">
                digital charting
              </Link>
              , and{' '}
              <Link href="/solutions/billing-and-invoicing" className="font-medium text-teal-600 hover:underline">
                billing
              </Link>
              , every part of DentoD is designed to be fast, connected, and effortless to adopt.
            </p>
          </div>
        </div>
      </section>

      {/* DataZoro ownership */}
      <section className="mx-auto max-w-[760px] px-5 py-12 md:px-8">
        <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-6 md:p-8">
          <p className="mb-2 text-[13px] font-semibold uppercase tracking-widest text-teal-500">
            A DataZoro Company
          </p>
          <h2 className="mb-3 text-xl font-bold text-slate-900">Owned &amp; Operated by DataZoro</h2>
          <p className="text-[15px] leading-relaxed text-slate-600">
            DentoD is a product owned and operated by{' '}
            <a
              href="https://www.datazoro.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-teal-600 hover:underline"
            >
              DataZoro
            </a>
            , a technology company building modern software products. DentoD is backed by DataZoro’s
            engineering, security, and support resources — giving your clinic the reliability of an
            established company behind every feature.
          </p>
          <a
            href="https://www.datazoro.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-teal-700"
          >
            Visit DataZoro →
          </a>
        </div>
      </section>

      <CtaBanner />
    </>
  )
}
