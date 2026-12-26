import type { Metadata } from 'next'
import Link from 'next/link'
import * as LucideIcons from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { featureCategories } from '@/data/features'

export const metadata: Metadata = {
  title: 'Features — Everything Your Dental Clinic Needs',
  description:
    'Explore the comprehensive dental software features built into DentoD — from online booking and FDI charting to billing, insurance management, and custom branding.',
}

function getIcon(name: string): LucideIcon {
  return (LucideIcons as unknown as Record<string, LucideIcon>)[name] ?? LucideIcons.Circle
}

export default function FeaturesPage() {
  return (
    <main className="bg-[#f8f9fc] min-h-screen">
      {/* Hero */}
      <section className="pt-20 pb-12 text-center">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 leading-tight tracking-tight">
            Everything Your Dental Clinic Needs
          </h1>
          <p className="mt-4 text-lg text-slate-500 max-w-2xl mx-auto">
            One platform covering the full patient journey — from first booking to final invoice.
            No stitched-together tools, no missing pieces.
          </p>
        </div>
      </section>

      {/* Feature Categories */}
      <section className="pb-20">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8">
          {featureCategories.map((category, catIndex) => {
            return (
              <div key={category.name}>
                <h2
                  className={`text-xl font-bold text-slate-900 mb-5 ${catIndex === 0 ? '' : 'mt-12'}`}
                >
                  {category.name}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {category.features.map((feature) => {
                    const Icon = getIcon(feature.iconName)
                    return (
                      <div
                        key={feature.title}
                        className="bg-white rounded-2xl p-5 border border-slate-200/60 transition-colors hover:border-teal-200 group"
                        style={{
                          boxShadow:
                            '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)',
                        }}
                      >
                        <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center mb-3 group-hover:bg-teal-100 transition-colors">
                          <Icon className="w-5 h-5 text-teal-600" strokeWidth={1.75} />
                        </div>
                        <p className="text-[15px] font-semibold text-slate-900 mb-1">
                          {feature.title}
                        </p>
                        <p className="text-[14px] text-slate-500 leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}

          {/* CTA */}
          <div className="mt-16 text-center">
            <p className="text-slate-500 mb-4 text-[15px]">
              Ready to put these features to work for your clinic?
            </p>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-[15px] font-semibold px-6 py-3 rounded-xl transition-colors"
            >
              See Pricing →
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
