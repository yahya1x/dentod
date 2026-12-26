import { HeroSection } from './components/hero-section'
import { BenefitsGrid } from './components/benefits-grid'
import { HowItWorks } from './components/how-it-works'
import { ScreenshotShowcase } from './components/screenshot-showcase'
import { Testimonials } from './components/testimonials'
import { CtaBanner } from './components/cta-banner'

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <BenefitsGrid />
      <HowItWorks />
      <ScreenshotShowcase />
      <Testimonials />
      <CtaBanner />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'DentoD',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            description:
              'Modern dental practice management software with branded portals, online booking, dental charting, billing, and more.',
            offers: {
              '@type': 'AggregateOffer',
              priceCurrency: 'USD',
              lowPrice: '29',
              highPrice: '149',
            },
          }),
        }}
      />
    </>
  )
}
