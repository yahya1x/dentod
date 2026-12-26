import type { Metadata } from 'next'
import Link from 'next/link'
import * as LucideIcons from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { CtaBanner } from '../components/cta-banner'

export const metadata: Metadata = {
  title: 'Benefits of DentoD — Why Clinics Choose Our Dental Software',
  description:
    'What are the benefits of DentoD? Cloud access, zero IT overhead, a fully branded patient portal, faster onboarding, and predictable pricing for dental clinics.',
}

function getIcon(name: string): LucideIcon {
  return (LucideIcons as unknown as Record<string, LucideIcon>)[name] ?? LucideIcons.Circle
}

const benefits: { iconName: string; title: string; description: string }[] = [
  {
    iconName: 'Cloud',
    title: 'No Servers, No IT Department',
    description:
      'DentoD is cloud-native. There is nothing to install, no server to maintain, and no IT contractor on speed dial. Updates and backups happen automatically so you can focus on dentistry.',
  },
  {
    iconName: 'Globe',
    title: 'Access Your Practice From Anywhere',
    description:
      'Schedules, charts, records, and billing live securely online. Check tomorrow’s appointments from home or move between locations — all from any device, no VPN required.',
  },
  {
    iconName: 'Palette',
    title: 'Your Brand, Front and Center',
    description:
      'A fully white-labeled patient portal and booking page on your own subdomain. Patients experience your clinic, not our software — building equity in your brand.',
  },
  {
    iconName: 'Zap',
    title: 'Live in Minutes, Not Months',
    description:
      'Sign up, add your logo, invite your team, and start seeing patients the same day. No lengthy server provisioning or on-site installation.',
  },
  {
    iconName: 'ShieldCheck',
    title: 'Secure and Private by Design',
    description:
      'Encryption in transit and at rest, per-practice data isolation, and automatic backups protect your patients’ information and support your compliance obligations.',
  },
  {
    iconName: 'Wallet',
    title: 'Transparent, Predictable Pricing',
    description:
      'All-inclusive plans with no hidden fees and no annual contract. Everything your clinic needs is bundled into one predictable monthly cost.',
  },
  {
    iconName: 'CalendarCheck',
    title: 'Fewer No-Shows, Fuller Schedule',
    description:
      '24/7 online booking and automated reminders keep chairs full and cut missed appointments — without adding work for your front desk.',
  },
  {
    iconName: 'Layers',
    title: 'One Connected Platform',
    description:
      'Charting flows into treatment plans, and plans flow into billing. No double entry, no stitched-together tools, no missing pieces across the patient journey.',
  },
]

export default function BenefitsPage() {
  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            The Benefits of DentoD
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-slate-500">
            DentoD is the modern, cloud-based way to run a dental clinic — built to remove the
            overhead, friction, and cost of legacy software. Here is what your practice gains by
            making the switch.
          </p>
        </div>
      </section>

      {/* Benefits grid */}
      <section className="mx-auto max-w-[1200px] px-5 pb-16 md:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((benefit) => {
            const Icon = getIcon(benefit.iconName)
            return (
              <div
                key={benefit.title}
                className="rounded-2xl border border-slate-200/60 bg-white p-5"
                style={{
                  boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)',
                }}
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50">
                  <Icon className="h-5 w-5 text-teal-600" strokeWidth={1.75} />
                </div>
                <p className="mb-1 text-[15px] font-semibold text-slate-900">{benefit.title}</p>
                <p className="text-[14px] leading-relaxed text-slate-500">{benefit.description}</p>
              </div>
            )
          })}
        </div>

        {/* Cross-links */}
        <div className="mx-auto mt-12 max-w-2xl rounded-2xl border border-slate-200/60 bg-slate-50/60 p-6 text-center">
          <p className="text-[15px] text-slate-600">
            Want the detail? Explore our{' '}
            <Link href="/solutions" className="font-medium text-teal-600 hover:underline">
              solutions
            </Link>
            , browse the full{' '}
            <Link href="/features" className="font-medium text-teal-600 hover:underline">
              feature set
            </Link>
            , or see how DentoD stacks up on our{' '}
            <Link href="/compare" className="font-medium text-teal-600 hover:underline">
              comparison page
            </Link>
            .
          </p>
        </div>
      </section>

      <CtaBanner />
    </>
  )
}
