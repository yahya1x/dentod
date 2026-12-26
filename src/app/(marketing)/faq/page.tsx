import type { Metadata } from 'next'
import { FaqSection } from '../components/faq-section'
import { CtaBanner } from '../components/cta-banner'

export const metadata: Metadata = {
  title: 'Frequently Asked Questions — DentoD Dental Software',
  description:
    'Answers to common questions about DentoD dental practice management software — pricing, onboarding, data migration, security, branding, and support.',
}

const faqs = [
  {
    question: 'What is DentoD?',
    answer:
      'DentoD is modern, cloud-based dental practice management software. It covers the full patient journey — online booking, a branded patient portal, digital charting, scheduling, and billing — in one platform with nothing to install.',
  },
  {
    question: 'How long does it take to get started?',
    answer:
      'Most clinics are live the same day. You sign up, add your logo and colors, invite your team, and start seeing patients — no server provisioning or on-site installation required.',
  },
  {
    question: 'Do I need to install anything or buy a server?',
    answer:
      'No. DentoD is fully cloud-based and runs in any modern web browser. There are no servers to buy or maintain, and updates and backups happen automatically.',
  },
  {
    question: 'Can I migrate my data from my current software?',
    answer:
      'Yes. Our team handles data migration and onboarding so your patient records, history, and balances arrive intact. We help you time the switch to minimize any disruption to your practice.',
  },
  {
    question: 'Is my patient data secure?',
    answer:
      'Yes. DentoD encrypts data in transit and at rest, isolates each practice’s data so it is never commingled, and backs everything up automatically to secure, redundant infrastructure.',
  },
  {
    question: 'Is the patient portal really branded as my clinic?',
    answer:
      'Yes. DentoD is fully white-labeled. Your patient portal and booking page run on your own subdomain with your logo and colors. Patients experience your clinic, not the DentoD name.',
  },
  {
    question: 'How does pricing work?',
    answer:
      'DentoD uses transparent, all-inclusive pricing with no hidden add-on fees and no annual contract. Everything your clinic needs is bundled into one predictable monthly cost. See our pricing page for current plans.',
  },
  {
    question: 'Can I access DentoD from multiple locations or devices?',
    answer:
      'Yes. Because DentoD is cloud-native, you and your team can access your practice from any device, anywhere, without a VPN — ideal for multi-location groups and remote work.',
  },
  {
    question: 'Does online booking sync with my staff schedule?',
    answer:
      'Yes. Online booking reads from the same live calendar your front desk uses, so availability is always accurate and double-bookings are prevented.',
  },
  {
    question: 'Who owns and operates DentoD?',
    answer:
      'DentoD is a product owned and operated by DataZoro, a technology company building modern software products. That means DentoD is backed by an established company’s engineering, security, and support resources.',
  },
]

export default function FaqPage() {
  return (
    <>
      <section className="mx-auto max-w-[1200px] px-5 pt-16 md:px-8 md:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-slate-500">
            Everything you need to know about DentoD. Can’t find what you’re looking for? Reach out
            and our team will be happy to help.
          </p>
        </div>
      </section>

      <FaqSection faqs={faqs} />

      <CtaBanner />
    </>
  )
}
