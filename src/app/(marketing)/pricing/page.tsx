import { prisma } from '@/lib/db'
import { PricingCards } from '../components/pricing-cards'
import { FaqSection } from '../components/faq-section'
import { CtaBanner } from '../components/cta-banner'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Pricing — Simple Plans for Every Dental Clinic',
  description:
    'Transparent pricing for DentoD dental clinic software. Start free, upgrade when you grow. No hidden fees.',
}

const PRICING_FAQS = [
  {
    question: 'Is there a free trial?',
    answer:
      'Yes! Every plan comes with a free 14-day trial. No credit card required to start.',
  },
  {
    question: 'Can I switch plans later?',
    answer:
      'Absolutely. Upgrade or downgrade anytime from your clinic dashboard. Changes take effect immediately.',
  },
  {
    question: 'What payment methods do you accept?',
    answer:
      'We accept all major credit cards, bank transfers, and can arrange custom billing for larger clinics.',
  },
  {
    question: 'Is there a setup fee?',
    answer:
      'No setup fees, ever. Sign up, brand your portal, and go live in minutes.',
  },
  {
    question: 'What happens when my trial ends?',
    answer:
      'Your data is preserved. Choose a plan to continue, or export your data. We never hold your data hostage.',
  },
]

export default async function PricingPage() {
  const packages = await prisma.package.findMany({
    include: { bullets: { orderBy: { sortOrder: 'asc' } } },
    orderBy: { sortOrder: 'asc' },
  })

  return (
    <>
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            Simple, Transparent Pricing
          </h1>
          <p className="mt-3 text-[16px] text-slate-500">
            Start free. Upgrade when you grow. No hidden fees, no surprises.
          </p>
        </div>
        <PricingCards packages={packages} />
      </section>
      <FaqSection faqs={PRICING_FAQS} />
      <CtaBanner />
    </>
  )
}
