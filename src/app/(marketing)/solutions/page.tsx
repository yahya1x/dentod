import type { Metadata } from 'next'
import Link from 'next/link'
import * as LucideIcons from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { solutions } from '@/data/solutions'
import { CtaBanner } from '../components/cta-banner'

export const metadata: Metadata = {
  title: 'Solutions — Everything Your Dental Clinic Needs',
  description:
    'Explore DentoD solutions for dental clinics — online booking, branded patient portals, digital charting, billing, scheduling, reporting, and more.',
}

function getIcon(name: string): LucideIcon {
  return (LucideIcons as unknown as Record<string, LucideIcon>)[name] ?? LucideIcons.Circle
}

export default function SolutionsPage() {
  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            Solutions for Every Part of Your Practice
          </h1>
          <p className="mt-4 text-[16px] text-slate-500 leading-relaxed">
            From the first online booking to the final invoice, DentoD covers the full patient
            journey in one cloud platform. Explore each solution below to see how it helps your
            clinic run smoother.
          </p>
        </div>
      </section>

      {/* Solution cards */}
      <section className="mx-auto max-w-[1200px] px-5 pb-16 md:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {solutions.map((solution) => {
            const Icon = getIcon(solution.iconName)
            return (
              <Link
                key={solution.slug}
                href={`/solutions/${solution.slug}`}
                className="group flex flex-col rounded-2xl border border-slate-200/60 bg-white p-5 transition-all hover:border-teal-200 hover:shadow-md"
                style={{
                  boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)',
                }}
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 transition-colors group-hover:bg-teal-100">
                  <Icon className="h-5 w-5 text-teal-600" strokeWidth={1.75} />
                </div>
                <p className="mb-1 text-[15px] font-semibold text-slate-900">{solution.name}</p>
                <p className="flex-1 text-[14px] leading-relaxed text-slate-500">
                  {solution.tagline}
                </p>
                <span className="mt-3 text-[13px] font-medium text-teal-600 group-hover:underline">
                  Learn more →
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <CtaBanner />
    </>
  )
}
