import type { Metadata } from 'next'
import { MarketingNav } from './components/marketing-nav'
import { MarketingFooter } from './components/marketing-footer'

export const metadata: Metadata = {
  title: {
    default: 'DentoD — Modern Dental Clinic Software | Your Brand, Zero Hassle',
    template: '%s | DentoD',
  },
  description:
    'The #1 OpenDental & Dentrix alternative. Cloud-based dental practice management software with branded portals, online booking, dental charting, billing, and more. Live in 5 minutes.',
  openGraph: { type: 'website', siteName: 'DentoD', locale: 'en_US' },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
}

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <MarketingNav />
      <main>{children}</main>
      <MarketingFooter />
    </>
  )
}
