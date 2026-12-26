# DentoD Landing Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a marketing website at the root domain with homepage, features, pricing (dynamic from DB), competitor comparison pages, blog, and full SEO/AEO optimization.

**Architecture:** Next.js App Router with a `(marketing)` route group. All pages are Server Components (SSR). Pricing + package bullets fetched from DB. Comparison data and blog posts from static files. Shared marketing layout with sticky nav + footer.

**Tech Stack:** Next.js 16, Tailwind v4, lucide-react, Prisma 7 (existing), gray-matter + remark for blog markdown.

**Spec:** `docs/superpowers/specs/2026-06-01-landing-page-design.md`

---

## File Map

### Database Changes
- **Modify:** `prisma/schema.prisma` — Add price/discount/billing fields to Package, add PackageBullet model
- **Modify:** `prisma/seed.ts` — Seed bullets + pricing for existing packages

### Proxy
- **Modify:** `src/proxy.ts` — Allow root domain requests through to marketing pages

### Marketing Layout
- **Create:** `src/app/(marketing)/layout.tsx` — Shared nav + footer wrapper
- **Create:** `src/app/(marketing)/components/marketing-nav.tsx` — Sticky nav with mobile menu
- **Create:** `src/app/(marketing)/components/marketing-footer.tsx` — 4-column footer

### Homepage
- **Create:** `src/app/(marketing)/page.tsx` — Homepage with all sections
- **Create:** `src/app/(marketing)/components/hero-section.tsx` — Split hero with screenshot
- **Create:** `src/app/(marketing)/components/social-proof.tsx` — Trust indicators
- **Create:** `src/app/(marketing)/components/benefits-grid.tsx` — 3 benefit cards
- **Create:** `src/app/(marketing)/components/how-it-works.tsx` — 3-step flow
- **Create:** `src/app/(marketing)/components/screenshot-showcase.tsx` — Product screenshots
- **Create:** `src/app/(marketing)/components/testimonials.tsx` — Testimonial cards
- **Create:** `src/app/(marketing)/components/cta-banner.tsx` — Gradient CTA

### Features Page
- **Create:** `src/app/(marketing)/features/page.tsx`

### Pricing Page
- **Create:** `src/app/(marketing)/pricing/page.tsx` — Dynamic from DB
- **Create:** `src/app/(marketing)/components/pricing-cards.tsx` — Package cards with bullets
- **Create:** `src/app/(marketing)/components/faq-section.tsx` — Expandable FAQ with schema markup

### Comparison Pages
- **Create:** `src/app/(marketing)/compare/page.tsx` — Overview
- **Create:** `src/app/(marketing)/compare/[competitor]/page.tsx` — Dynamic competitor page
- **Create:** `src/app/(marketing)/components/comparison-table.tsx` — Reusable table
- **Create:** `src/data/comparisons/opendental.ts`
- **Create:** `src/data/comparisons/dentrix.ts`
- **Create:** `src/data/comparisons/curve-dental.ts`
- **Create:** `src/data/comparisons/types.ts`

### Blog
- **Create:** `src/app/(marketing)/blog/page.tsx` — Blog listing
- **Create:** `src/app/(marketing)/blog/[slug]/page.tsx` — Post renderer
- **Create:** `src/app/(marketing)/components/blog-card.tsx`
- **Create:** `content/blog/why-switch-from-opendental.md`
- **Create:** `content/blog/dental-software-comparison-2026.md`
- **Create:** `content/blog/how-to-choose-dental-practice-management.md`

### SEO
- **Create:** `src/app/sitemap.ts` — Auto sitemap
- **Create:** `src/app/robots.ts` — Robots.txt
- **Modify:** `src/app/layout.tsx` — Update default metadata

### Data Files
- **Create:** `src/data/testimonials.ts`
- **Create:** `src/data/benefits.ts`
- **Create:** `src/data/features.ts`

---

## Task 1: Database Schema — Add Pricing & Bullets to Package

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: Add pricing fields and PackageBullet model to schema**

```prisma
// Add these fields to the existing Package model, after description:
  price           Decimal?  @db.Decimal(10, 2)
  discountPrice   Decimal?  @map("discount_price") @db.Decimal(10, 2)
  billingPeriod   String    @default("monthly") @map("billing_period") // "monthly" | "yearly"
  isPopular       Boolean   @default(false) @map("is_popular")
  sortOrder       Int       @default(0) @map("sort_order")
  bullets         PackageBullet[]

// Add this new model after PackageModule:
model PackageBullet {
  id        String  @id @default(cuid())
  packageId String  @map("package_id")
  text      String
  included  Boolean @default(true)  // true = checkmark, false = x-mark (shows what's NOT included)
  sortOrder Int     @default(0) @map("sort_order")
  package   Package @relation(fields: [packageId], references: [id], onDelete: Cascade)

  @@map("package_bullets")
}
```

- [ ] **Step 2: Run migration**

Run: `npx prisma migrate dev --name add-package-pricing-bullets`
Expected: Migration applies successfully, new columns + table created.

- [ ] **Step 3: Seed pricing data for existing packages**

Add to `prisma/seed.ts` — after existing package seeding, update them with pricing and create bullets:

```typescript
// Update Starter package
await prisma.package.update({
  where: { name: 'Starter' },
  data: {
    price: 29,
    billingPeriod: 'monthly',
    sortOrder: 0,
    bullets: {
      create: [
        { text: 'Online Booking Portal', included: true, sortOrder: 0 },
        { text: 'Automated Email Reminders', included: true, sortOrder: 1 },
        { text: 'Up to 2 Staff Accounts', included: true, sortOrder: 2 },
        { text: 'Your Brand & Subdomain', included: true, sortOrder: 3 },
        { text: 'Patient Portal', included: false, sortOrder: 4 },
        { text: 'Dental Charting', included: false, sortOrder: 5 },
        { text: 'Billing & Invoicing', included: false, sortOrder: 6 },
      ],
    },
  },
})

// Update Professional package
await prisma.package.update({
  where: { name: 'Professional' },
  data: {
    price: 79,
    billingPeriod: 'monthly',
    isPopular: true,
    sortOrder: 1,
    bullets: {
      create: [
        { text: 'Everything in Starter', included: true, sortOrder: 0 },
        { text: 'Patient Portal & Intake Forms', included: true, sortOrder: 1 },
        { text: 'Multi-Doctor Calendar', included: true, sortOrder: 2 },
        { text: 'FDI Dental Charting', included: true, sortOrder: 3 },
        { text: 'Treatment Plans & Prescriptions', included: true, sortOrder: 4 },
        { text: 'X-Ray Management', included: true, sortOrder: 5 },
        { text: 'Billing & Invoicing', included: true, sortOrder: 6 },
        { text: 'Post-Op Instructions', included: true, sortOrder: 7 },
        { text: 'Unlimited Staff Accounts', included: true, sortOrder: 8 },
        { text: 'Insurance Management', included: false, sortOrder: 9 },
        { text: 'Financial Reports', included: false, sortOrder: 10 },
      ],
    },
  },
})

// Update Premium package
await prisma.package.update({
  where: { name: 'Premium' },
  data: {
    price: 149,
    billingPeriod: 'monthly',
    sortOrder: 2,
    bullets: {
      create: [
        { text: 'Everything in Professional', included: true, sortOrder: 0 },
        { text: 'Insurance Split & Claims', included: true, sortOrder: 1 },
        { text: 'Financial Reports & Export', included: true, sortOrder: 2 },
        { text: 'Revenue Analytics', included: true, sortOrder: 3 },
        { text: 'Priority Support', included: true, sortOrder: 4 },
      ],
    },
  },
})
```

- [ ] **Step 4: Run seed**

Run: `npx prisma db seed`
Expected: Packages updated with pricing and bullets.

- [ ] **Step 5: Commit**

```bash
git add prisma/schema.prisma prisma/seed.ts
git commit -m "feat: add pricing, discount, and marketing bullets to Package model"
```

---

## Task 2: Proxy Update — Serve Marketing Pages on Root Domain

**Files:**
- Modify: `src/proxy.ts:61-148`

- [ ] **Step 1: Update proxy to pass through root domain requests to marketing pages**

In `src/proxy.ts`, replace the bottom section (line 141-143, the "No subdomain / unknown" block) with:

```typescript
  // --- No subdomain = root domain → marketing site ---
  const reqHeaders = new Headers(request.headers)
  reqHeaders.set('x-pathname', pathname)
  return NextResponse.next({ request: { headers: reqHeaders } })
```

Also update the `isSuperAdmin` check to only match `app` subdomain in dev, not bare domain. Replace lines 82-84:

```typescript
  const isSuperAdmin = subdomain === superAdminSubdomain
```

This means in development, you access admin via `app.lvh.me:3000` and marketing via `lvh.me:3000`.

- [ ] **Step 2: Move existing root page to avoid conflict**

The current `src/app/page.tsx` handles tenant root + shows a placeholder. The `(marketing)` route group's `page.tsx` will replace it for root domain. Delete the old root page:

Delete `src/app/page.tsx` — the marketing homepage at `src/app/(marketing)/page.tsx` will serve `/`. Tenant root `/` is handled by `src/app/(tenant)/page.tsx` (which already exists via the route group, proxied by subdomain headers).

- [ ] **Step 3: Commit**

```bash
git add src/proxy.ts
git rm src/app/page.tsx
git commit -m "feat: proxy serves marketing site on root domain, admin via app subdomain only"
```

---

## Task 3: Marketing Layout — Nav & Footer

**Files:**
- Create: `src/app/(marketing)/layout.tsx`
- Create: `src/app/(marketing)/components/marketing-nav.tsx`
- Create: `src/app/(marketing)/components/marketing-footer.tsx`

- [ ] **Step 1: Create marketing layout**

`src/app/(marketing)/layout.tsx`:

```tsx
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
  openGraph: {
    type: 'website',
    siteName: 'DentoD',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
  },
  robots: {
    index: true,
    follow: true,
  },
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
```

- [ ] **Step 2: Create sticky navigation**

`src/app/(marketing)/components/marketing-nav.tsx`:

```tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, X, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_LINKS = [
  { label: 'Features', href: '/features' },
  {
    label: 'Compare',
    href: '/compare',
    children: [
      { label: 'vs OpenDental', href: '/compare/opendental' },
      { label: 'vs Dentrix', href: '/compare/dentrix' },
      { label: 'vs Curve Dental', href: '/compare/curve-dental' },
      { label: 'See All', href: '/compare' },
    ],
  },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
]

export function MarketingNav() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)

  return (
    <header
      className="sticky top-0 z-50 border-b border-slate-200/60 bg-white/80 backdrop-blur-lg"
      style={{
        boxShadow: '0 1px 3px 0 rgba(0,0,0,0.03)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 md:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            D
          </div>
          <span className="text-lg font-semibold text-slate-900">
            Dento<span className="text-indigo-600">D</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) =>
            link.children ? (
              <div
                key={link.label}
                className="relative"
                onMouseEnter={() => setCompareOpen(true)}
                onMouseLeave={() => setCompareOpen(false)}
              >
                <button className="flex items-center gap-1 rounded-lg px-3 py-2 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900">
                  {link.label}
                  <ChevronDown
                    size={14}
                    className={cn(
                      'transition-transform',
                      compareOpen && 'rotate-180'
                    )}
                  />
                </button>
                {compareOpen && (
                  <div
                    className="absolute left-0 top-full pt-1"
                    style={{ minWidth: '180px' }}
                  >
                    <div
                      className="rounded-xl border border-slate-200/60 bg-white p-1.5"
                      style={{
                        boxShadow:
                          '0 4px 16px -2px rgba(0,0,0,0.08), 0 2px 4px -1px rgba(0,0,0,0.04)',
                      }}
                    >
                      {link.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          className="block rounded-lg px-3 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                {link.label}
              </Link>
            )
          )}
        </nav>

        {/* Desktop CTA */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/pricing"
            className="text-[14px] font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            Log in
          </Link>
          <Link
            href="/pricing"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-[14px] font-semibold text-white transition-all hover:bg-indigo-700"
            style={{
              boxShadow:
                '0 1px 3px 0 rgba(99,102,241,0.3), 0 1px 2px -1px rgba(99,102,241,0.2)',
            }}
          >
            Start Free Trial
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <button
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-50 md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-slate-100 bg-white px-5 pb-4 pt-2 md:hidden">
          {NAV_LINKS.map((link) =>
            link.children ? (
              <div key={link.label}>
                <span className="block py-2.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  {link.label}
                </span>
                {link.children.map((child) => (
                  <Link
                    key={child.href}
                    href={child.href}
                    className="block py-2 pl-3 text-[14px] font-medium text-slate-600"
                    onClick={() => setMobileOpen(false)}
                  >
                    {child.label}
                  </Link>
                ))}
              </div>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                className="block py-2.5 text-[14px] font-medium text-slate-600"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            )
          )}
          <Link
            href="/pricing"
            className="mt-3 block w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-center text-[14px] font-semibold text-white"
            onClick={() => setMobileOpen(false)}
          >
            Start Free Trial
          </Link>
        </div>
      )}
    </header>
  )
}
```

- [ ] **Step 3: Create footer**

`src/app/(marketing)/components/marketing-footer.tsx`:

```tsx
import Link from 'next/link'

const FOOTER_LINKS = {
  Product: [
    { label: 'Features', href: '/features' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Compare', href: '/compare' },
  ],
  'Compare With': [
    { label: 'vs OpenDental', href: '/compare/opendental' },
    { label: 'vs Dentrix', href: '/compare/dentrix' },
    { label: 'vs Curve Dental', href: '/compare/curve-dental' },
  ],
  Resources: [
    { label: 'Blog', href: '/blog' },
    { label: 'Contact', href: 'mailto:hello@dentod.com' },
  ],
  Legal: [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
  ],
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-slate-200/60 bg-slate-50/50">
      <div className="mx-auto max-w-[1200px] px-5 py-12 md:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {Object.entries(FOOTER_LINKS).map(([group, links]) => (
            <div key={group}>
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                {group}
              </h3>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[14px] text-slate-600 transition-colors hover:text-indigo-600"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200/60 pt-6 md:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-xs font-bold text-white">
              D
            </div>
            <span className="text-sm font-medium text-slate-500">
              DentoD
            </span>
          </div>
          <p className="text-[13px] text-slate-400">
            &copy; {new Date().getFullYear()} DentoD. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/\(marketing\)/
git commit -m "feat: add marketing layout with sticky nav and footer"
```

---

## Task 4: Homepage — Hero + All Sections

**Files:**
- Create: `src/data/testimonials.ts`
- Create: `src/data/benefits.ts`
- Create: `src/app/(marketing)/components/hero-section.tsx`
- Create: `src/app/(marketing)/components/social-proof.tsx`
- Create: `src/app/(marketing)/components/benefits-grid.tsx`
- Create: `src/app/(marketing)/components/how-it-works.tsx`
- Create: `src/app/(marketing)/components/screenshot-showcase.tsx`
- Create: `src/app/(marketing)/components/testimonials.tsx`
- Create: `src/app/(marketing)/components/cta-banner.tsx`
- Create: `src/app/(marketing)/page.tsx`

**IMPORTANT:** Use the `frontend-design` skill when implementing this task. The hero, benefits, how-it-works, testimonials, and CTA sections must be visually polished, production-grade, and distinctive — not generic AI-looking UI. Follow the existing design language: Outfit font, indigo primary, soft shadows (`0 1px 3px 0 rgba(0,0,0,0.04)`), `rounded-2xl` cards, `border-slate-200/60`, slate grays. The hero is a split layout: text left, screenshot right.

- [ ] **Step 1: Create data files**

`src/data/benefits.ts`:
```typescript
import { Globe, Zap, ShieldCheck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface Benefit {
  icon: LucideIcon
  title: string
  description: string
}

export const benefits: Benefit[] = [
  {
    icon: Globe,
    title: 'Your Brand Everywhere',
    description:
      'Custom subdomain, your logo, your colors. Patients see your clinic, not our software.',
  },
  {
    icon: Zap,
    title: 'Live in 5 Minutes',
    description:
      'Sign up, brand it, go live. No installations, no servers, no waiting for IT.',
  },
  {
    icon: ShieldCheck,
    title: 'No IT Department Needed',
    description:
      'Cloud-hosted, auto-updates, we handle backups and security. You focus on dentistry.',
  },
]
```

`src/data/testimonials.ts`:
```typescript
export interface Testimonial {
  quote: string
  name: string
  role: string
  clinic: string
}

export const testimonials: Testimonial[] = [
  {
    quote:
      'We went from paper scheduling to a fully branded online booking portal in one afternoon. Our patients love it.',
    name: 'Dr. Sarah Mitchell',
    role: 'Clinic Owner',
    clinic: 'Bright Smile Dental',
  },
  {
    quote:
      'The dental charting and treatment tracking saves us hours every week. And it looks like our own custom software.',
    name: 'Dr. James Patel',
    role: 'Lead Dentist',
    clinic: 'ClearView Dental Care',
  },
  {
    quote:
      'Switching from OpenDental was the best decision. No more server maintenance, no more IT headaches.',
    name: 'Maria Gonzalez',
    role: 'Practice Manager',
    clinic: 'Family Dental Group',
  },
]
```

- [ ] **Step 2: Create hero section (split layout)**

`src/app/(marketing)/components/hero-section.tsx` — Text left with badge, H1, subtitle, 2 CTAs, trust line. Right side: dashboard screenshot placeholder (bordered, rounded, shadowed container for a real screenshot image). Use `next/image` with a placeholder div until real screenshots are added. Add subtle gradient bg.

- [ ] **Step 3: Create social proof bar**

`src/app/(marketing)/components/social-proof.tsx` — 3 stats in a row: "50+ Clinics", "10,000+ Appointments", "25,000+ Patients". Centered, subtle bg-slate-50 strip with border-y.

- [ ] **Step 4: Create benefits grid**

`src/app/(marketing)/components/benefits-grid.tsx` — Import from `@/data/benefits`. 3 cards in a grid. Each: icon in indigo-50 circle, title, description. Hover lift effect. Match StatCard shadow style.

- [ ] **Step 5: Create how-it-works**

`src/app/(marketing)/components/how-it-works.tsx` — 3 numbered steps with connector lines. "Sign Up" → "Brand It" → "Go Live". Horizontal on desktop, vertical on mobile. Numbers in indigo circles.

- [ ] **Step 6: Create screenshot showcase**

`src/app/(marketing)/components/screenshot-showcase.tsx` — Section with heading "See What You Get". Alternating left-right layout for 3 screenshots: Dashboard, Booking Portal, Dental Chart. Each with a caption. Screenshot containers use `rounded-2xl border border-slate-200/60` with soft shadow. Placeholder divs with `bg-gradient-to-br from-slate-100 to-slate-50` and descriptive text until real images are added.

- [ ] **Step 7: Create testimonials**

`src/app/(marketing)/components/testimonials.tsx` — Import from `@/data/testimonials`. 3 cards in a grid. Each: quote with large quotation mark, name, role, clinic. Card style matching dashboard (soft shadow, rounded-2xl, border).

- [ ] **Step 8: Create CTA banner**

`src/app/(marketing)/components/cta-banner.tsx` — Full-width with `bg-gradient-to-r from-indigo-600 to-indigo-700`. White text: "Ready to modernize your clinic?" + "Start Free Trial" white button + "No credit card required" trust line.

- [ ] **Step 9: Assemble homepage**

`src/app/(marketing)/page.tsx`:
```tsx
import { HeroSection } from './components/hero-section'
import { SocialProof } from './components/social-proof'
import { BenefitsGrid } from './components/benefits-grid'
import { HowItWorks } from './components/how-it-works'
import { ScreenshotShowcase } from './components/screenshot-showcase'
import { Testimonials } from './components/testimonials'
import { CtaBanner } from './components/cta-banner'

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <SocialProof />
      <BenefitsGrid />
      <HowItWorks />
      <ScreenshotShowcase />
      <Testimonials />
      <CtaBanner />

      {/* Schema.org structured data */}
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
```

- [ ] **Step 10: Verify homepage renders**

Run: `npm run dev`
Visit: `http://lvh.me:3000`
Expected: Full homepage with all sections, responsive on mobile.

- [ ] **Step 11: Commit**

```bash
git add src/app/\(marketing\)/ src/data/
git commit -m "feat: build homepage with hero, benefits, how-it-works, screenshots, testimonials, CTA"
```

---

## Task 5: Features Page

**Files:**
- Create: `src/data/features.ts`
- Create: `src/app/(marketing)/features/page.tsx`

- [ ] **Step 1: Create features data**

`src/data/features.ts` — Array of feature categories, each with features. Categories: "Booking & Scheduling", "Patient Management", "Clinical Tools", "Billing & Finance", "Branding & Customization". Each feature: icon (lucide), title, description.

- [ ] **Step 2: Create features page**

`src/app/(marketing)/features/page.tsx` — Server Component. Metadata with title "Features — Everything Your Dental Clinic Needs". Render feature categories as sections, each with a grid of feature cards. CTA at bottom linking to pricing. Include relevant structured data.

- [ ] **Step 3: Verify and commit**

Run: `npm run dev`, visit `/features`
Expected: All feature categories render with icons.

```bash
git add src/data/features.ts src/app/\(marketing\)/features/
git commit -m "feat: add features page with categorized feature grid"
```

---

## Task 6: Pricing Page — Dynamic from DB

**Files:**
- Create: `src/app/(marketing)/components/pricing-cards.tsx`
- Create: `src/app/(marketing)/components/faq-section.tsx`
- Create: `src/app/(marketing)/pricing/page.tsx`

- [ ] **Step 1: Create pricing cards component**

`src/app/(marketing)/components/pricing-cards.tsx` — Server Component that receives packages as props. Maps over packages, renders a card for each. Card shows: name, price (formatted), billing period, bullets with checkmarks (included=true, green check) and x-marks (included=false, muted x). Popular package gets indigo border + "Most Popular" badge. CTA button per card.

- [ ] **Step 2: Create FAQ section with schema markup**

`src/app/(marketing)/components/faq-section.tsx` — Client Component (needs accordion toggle). Receives `faqs: { question: string; answer: string }[]` as props. Expandable items with ChevronDown animation. Also renders `FAQPage` schema.org JSON-LD.

- [ ] **Step 3: Create pricing page**

`src/app/(marketing)/pricing/page.tsx`:

```tsx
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
    include: {
      bullets: { orderBy: { sortOrder: 'asc' } },
    },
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
```

- [ ] **Step 4: Verify pricing loads from DB**

Run: `npm run dev`, visit `/pricing`
Expected: Package cards render with prices and bullets from DB. FAQ accordion works. Schema.org JSON-LD present in page source.

- [ ] **Step 5: Commit**

```bash
git add src/app/\(marketing\)/pricing/ src/app/\(marketing\)/components/pricing-cards.tsx src/app/\(marketing\)/components/faq-section.tsx
git commit -m "feat: add dynamic pricing page with DB-driven packages and FAQ"
```

---

## Task 7: Comparison Data & Table Component

**Files:**
- Create: `src/data/comparisons/types.ts`
- Create: `src/data/comparisons/opendental.ts`
- Create: `src/data/comparisons/dentrix.ts`
- Create: `src/data/comparisons/curve-dental.ts`
- Create: `src/app/(marketing)/components/comparison-table.tsx`

- [ ] **Step 1: Create comparison types**

`src/data/comparisons/types.ts`:
```typescript
export interface CompetitorData {
  slug: string
  name: string
  fullName: string
  tagline: string  // "The Modern Alternative for Dental Clinics"
  verdict: string[]  // 3 bullet quick verdict
  features: {
    category: string
    items: {
      feature: string
      dentod: boolean | string
      competitor: boolean | string
    }[]
  }[]
  differences: {
    title: string
    description: string
    icon: string  // lucide icon name
  }[]
  competitorPricing: string  // e.g. "~$179/mo per provider + server costs"
  faqs: { question: string; answer: string }[]
}
```

- [ ] **Step 2: Create OpenDental comparison data**

`src/data/comparisons/opendental.ts` — Full comparison data. Features table covering: Cloud-based, Setup Time, Mobile Access, Online Booking, Patient Portal, Dental Charting, Billing, Email Reminders, White-Label Branding, Updates, Maintenance. Key differences: Setup (days vs minutes), Cost ($537+/mo for 3 docs vs flat rate), Mobile (desktop-only vs any device), Branding (none vs full). FAQs: "Can I migrate from OpenDental?", "Is DentoD open source?", "Does DentoD work offline?", "How does DentoD compare on dental charting?"

- [ ] **Step 3: Create Dentrix comparison data**

`src/data/comparisons/dentrix.ts` — Similar structure. Focus on: annual lock-in vs flexible, Ascend vs cloud-native, steep learning curve vs intuitive, add-on pricing vs included.

- [ ] **Step 4: Create Curve Dental comparison data**

`src/data/comparisons/curve-dental.ts` — Focus on: no white-label vs branded, higher cost vs affordable, similar cloud approach but DentoD adds branding.

- [ ] **Step 5: Create comparison table component**

`src/app/(marketing)/components/comparison-table.tsx` — Server Component. Renders a feature comparison table from the data. DentoD column highlighted with `bg-indigo-50/50`. Checkmarks (green) and x-marks (red/muted) for boolean values, text for string values. Responsive: horizontal scroll on mobile with sticky first column.

- [ ] **Step 6: Commit**

```bash
git add src/data/comparisons/ src/app/\(marketing\)/components/comparison-table.tsx
git commit -m "feat: add comparison data for OpenDental, Dentrix, Curve Dental"
```

---

## Task 8: Comparison Pages

**Files:**
- Create: `src/app/(marketing)/compare/page.tsx`
- Create: `src/app/(marketing)/compare/[competitor]/page.tsx`

- [ ] **Step 1: Create overview comparison page**

`src/app/(marketing)/compare/page.tsx` — H1: "Best Dental Practice Management Software 2026". Intro paragraph. Multi-column table: DentoD vs OpenDental vs Dentrix vs Curve Dental. Import all 3 competitor data files, merge features. Links to individual pages. Metadata with SEO title + description.

- [ ] **Step 2: Create dynamic competitor comparison page**

`src/app/(marketing)/compare/[competitor]/page.tsx`:

```tsx
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { ComparisonTable } from '../../components/comparison-table'
import { FaqSection } from '../../components/faq-section'
import { CtaBanner } from '../../components/cta-banner'
import type { Metadata } from 'next'

// Import all competitor data
import { opendental } from '@/data/comparisons/opendental'
import { dentrix } from '@/data/comparisons/dentrix'
import { curveDental } from '@/data/comparisons/curve-dental'
import type { CompetitorData } from '@/data/comparisons/types'

const competitors: Record<string, CompetitorData> = {
  opendental,
  dentrix,
  'curve-dental': curveDental,
}

export function generateStaticParams() {
  return Object.keys(competitors).map((slug) => ({ competitor: slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ competitor: string }>
}): Promise<Metadata> {
  const { competitor: slug } = await params
  const data = competitors[slug]
  if (!data) return {}
  return {
    title: `DentoD vs ${data.name} — The Best Alternative in 2026`,
    description: `Compare DentoD with ${data.name}. See features, pricing, and why dental clinics are switching to DentoD.`,
  }
}

export default async function CompetitorPage({
  params,
}: {
  params: Promise<{ competitor: string }>
}) {
  const { competitor: slug } = await params
  const data = competitors[slug]
  if (!data) notFound()

  const packages = await prisma.package.findMany({
    include: { bullets: { orderBy: { sortOrder: 'asc' } } },
    orderBy: { sortOrder: 'asc' },
  })

  return (
    <>
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-24">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
          DentoD vs {data.name}
        </h1>
        <p className="mt-3 max-w-2xl text-[16px] text-slate-500">
          {data.tagline}
        </p>

        {/* Quick Verdict */}
        <div
          className="mt-8 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-6"
        >
          <h2 className="mb-3 text-[15px] font-semibold text-indigo-900">
            Quick Verdict
          </h2>
          <ul className="space-y-2">
            {data.verdict.map((point, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-[14px] text-indigo-800"
              >
                <span className="mt-0.5 text-indigo-500">✓</span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* Feature Comparison */}
        <div className="mt-12">
          <h2 className="mb-6 text-xl font-bold text-slate-900">
            Feature Comparison
          </h2>
          <ComparisonTable data={data} />
        </div>

        {/* Key Differences */}
        <div className="mt-12">
          <h2 className="mb-6 text-xl font-bold text-slate-900">
            Key Differences
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {data.differences.map((diff, i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-200/60 bg-white p-5"
                style={{
                  boxShadow:
                    '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)',
                }}
              >
                <h3 className="mb-2 text-[15px] font-semibold text-slate-900">
                  {diff.title}
                </h3>
                <p className="text-[14px] leading-relaxed text-slate-500">
                  {diff.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Pricing Comparison */}
        <div className="mt-12">
          <h2 className="mb-4 text-xl font-bold text-slate-900">
            Pricing Comparison
          </h2>
          <p className="text-[14px] text-slate-500">
            <strong className="text-slate-700">{data.name}:</strong>{' '}
            {data.competitorPricing}
          </p>
          <p className="mt-2 text-[14px] text-slate-500">
            <strong className="text-slate-700">DentoD:</strong> Starts at $
            {packages[0]?.price?.toString() ?? '29'}/mo per clinic. All
            features included in your plan.
          </p>
        </div>
      </section>

      <FaqSection faqs={data.faqs} />

      {/* Migration CTA */}
      <section className="mx-auto max-w-[1200px] px-5 pb-16 md:px-8">
        <div
          className="rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-700 p-8 text-center md:p-12"
          style={{
            boxShadow: '0 4px 16px -2px rgba(99,102,241,0.3)',
          }}
        >
          <h2 className="text-2xl font-bold text-white md:text-3xl">
            Switch from {data.name} in 5 Minutes
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[15px] text-indigo-100">
            No migration headaches. Sign up, set up your clinic, and start fresh
            with a modern platform.
          </p>
          <a
            href="/pricing"
            className="mt-6 inline-block rounded-xl bg-white px-6 py-3 text-[14px] font-semibold text-indigo-600 transition-all hover:bg-indigo-50"
          >
            Start Your Free Trial
          </a>
        </div>
      </section>

      {/* Schema.org */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: data.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
              },
            })),
          }),
        }}
      />
    </>
  )
}
```

- [ ] **Step 3: Verify all comparison pages**

Run: `npm run dev`
Visit: `/compare`, `/compare/opendental`, `/compare/dentrix`, `/compare/curve-dental`
Expected: Overview table renders. Each competitor page shows verdict, comparison table, differences, pricing, FAQ. Check page source for FAQPage schema markup.

- [ ] **Step 4: Commit**

```bash
git add src/app/\(marketing\)/compare/
git commit -m "feat: add comparison pages — overview + OpenDental/Dentrix/Curve Dental"
```

---

## Task 9: Blog System

**Files:**
- Create: `content/blog/why-switch-from-opendental.md`
- Create: `content/blog/dental-software-comparison-2026.md`
- Create: `content/blog/how-to-choose-dental-practice-management.md`
- Create: `src/app/(marketing)/components/blog-card.tsx`
- Create: `src/app/(marketing)/blog/page.tsx`
- Create: `src/app/(marketing)/blog/[slug]/page.tsx`
- Install: `gray-matter`, `remark`, `remark-html`

- [ ] **Step 1: Install blog dependencies**

Run: `npm install gray-matter remark remark-html`

- [ ] **Step 2: Create blog utility**

Create `src/lib/blog.ts`:

```typescript
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { remark } from 'remark'
import html from 'remark-html'

const BLOG_DIR = path.join(process.cwd(), 'content/blog')

export interface BlogPost {
  slug: string
  title: string
  description: string
  date: string
  tags: string[]
  author: string
  content: string  // raw markdown
}

export interface BlogPostWithHtml extends BlogPost {
  html: string
  readingTime: number  // minutes
}

export function getAllPosts(): BlogPost[] {
  if (!fs.existsSync(BLOG_DIR)) return []
  const files = fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith('.md'))
  return files
    .map((file) => {
      const slug = file.replace(/\.md$/, '')
      const raw = fs.readFileSync(path.join(BLOG_DIR, file), 'utf-8')
      const { data, content } = matter(raw)
      return {
        slug,
        title: data.title ?? slug,
        description: data.description ?? '',
        date: data.date ?? '',
        tags: data.tags ?? [],
        author: data.author ?? 'DentoD Team',
        content,
      }
    })
    .sort((a, b) => (a.date > b.date ? -1 : 1))
}

export async function getPostBySlug(
  slug: string
): Promise<BlogPostWithHtml | null> {
  const filePath = path.join(BLOG_DIR, `${slug}.md`)
  if (!fs.existsSync(filePath)) return null
  const raw = fs.readFileSync(filePath, 'utf-8')
  const { data, content } = matter(raw)
  const result = await remark().use(html).process(content)
  const words = content.split(/\s+/).length
  return {
    slug,
    title: data.title ?? slug,
    description: data.description ?? '',
    date: data.date ?? '',
    tags: data.tags ?? [],
    author: data.author ?? 'DentoD Team',
    content,
    html: result.toString(),
    readingTime: Math.max(1, Math.ceil(words / 200)),
  }
}
```

- [ ] **Step 3: Create 3 SEO blog posts**

Create markdown files in `content/blog/` with proper frontmatter and 400-600 word SEO-optimized content targeting:
- `why-switch-from-opendental.md` — targets "OpenDental alternative", "switch from OpenDental"
- `dental-software-comparison-2026.md` — targets "best dental software 2026", "dental practice management comparison"
- `how-to-choose-dental-practice-management.md` — targets "how to choose dental software", "dental clinic software guide"

Each post should naturally link to `/compare/*`, `/features`, and `/pricing` pages (internal linking for SEO).

- [ ] **Step 4: Create blog card component**

`src/app/(marketing)/components/blog-card.tsx` — Card with title, description, date, reading time, tags as pills. Matches dashboard card style (soft shadow, rounded-2xl, hover border change).

- [ ] **Step 5: Create blog listing page**

`src/app/(marketing)/blog/page.tsx` — Metadata: "DentoD Blog — Insights for Modern Dental Clinics". Grid of blog cards (2 columns on desktop). Uses `getAllPosts()`.

- [ ] **Step 6: Create blog post page**

`src/app/(marketing)/blog/[slug]/page.tsx` — Dynamic metadata from frontmatter. Renders HTML from markdown with prose styling. Author, date, reading time at top. CTA banner at bottom. Article schema.org structured data.

- [ ] **Step 7: Verify blog**

Run: `npm run dev`
Visit: `/blog` — should show 3 posts
Visit: `/blog/why-switch-from-opendental` — should render markdown as HTML
Check page source for Article schema.

- [ ] **Step 8: Commit**

```bash
git add content/blog/ src/lib/blog.ts src/app/\(marketing\)/blog/ src/app/\(marketing\)/components/blog-card.tsx package.json package-lock.json
git commit -m "feat: add blog with markdown posts, listing, and SEO schema"
```

---

## Task 10: SEO — Sitemap, Robots, Metadata

**Files:**
- Create: `src/app/sitemap.ts`
- Create: `src/app/robots.ts`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Create sitemap**

`src/app/sitemap.ts`:

```typescript
import type { MetadataRoute } from 'next'
import { getAllPosts } from '@/lib/blog'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dentod.com'

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts()

  const staticPages = [
    { url: BASE_URL, changeFrequency: 'weekly' as const, priority: 1.0 },
    {
      url: `${BASE_URL}/features`,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/pricing`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/compare`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/compare/opendental`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/compare/dentrix`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/compare/curve-dental`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/blog`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    },
  ]

  const blogPages = posts.map((post) => ({
    url: `${BASE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))

  return [...staticPages, ...blogPages]
}
```

- [ ] **Step 2: Create robots.txt**

`src/app/robots.ts`:

```typescript
import type { MetadataRoute } from 'next'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dentod.com'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/', '/login'],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}
```

- [ ] **Step 3: Update root layout metadata**

In `src/app/layout.tsx`, update the metadata export:

```typescript
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dentod.com'
  ),
  title: {
    default: 'DentoD — Modern Dental Clinic Software',
    template: '%s | DentoD',
  },
  description:
    'Cloud-based dental practice management software. Branded portals, online booking, dental charting, billing. The #1 OpenDental & Dentrix alternative.',
}
```

- [ ] **Step 4: Verify SEO**

Run: `npm run dev`
Visit: `/sitemap.xml` — should list all pages
Visit: `/robots.txt` — should show rules
View page source on homepage — check meta tags.

- [ ] **Step 5: Commit**

```bash
git add src/app/sitemap.ts src/app/robots.ts src/app/layout.tsx
git commit -m "feat: add sitemap, robots.txt, and root metadata for SEO"
```

---

## Task 11: Final Verification & Polish

- [ ] **Step 1: Run build to check for errors**

Run: `npm run build`
Expected: Build succeeds with no errors. All pages statically generated or server-rendered.

- [ ] **Step 2: Lighthouse audit**

Run dev server, open Chrome DevTools Lighthouse on homepage.
Target: 90+ Performance, 100 SEO, 95+ Accessibility.
Fix any issues flagged.

- [ ] **Step 3: Mobile responsiveness check**

Test all pages at 375px width (iPhone SE):
- Homepage: nav collapses to hamburger, hero stacks vertically, cards stack, text readable
- Pricing: cards stack vertically
- Compare: table scrolls horizontally
- Blog: cards go single column

- [ ] **Step 4: Cross-page navigation test**

Click through: Home → Features → Pricing → Compare → OpenDental → Blog → Post → Back to Home
All links work, nav stays sticky, no broken routes.

- [ ] **Step 5: Admin still works**

Visit: `http://app.lvh.me:3000/admin/dashboard`
Expected: Admin shell loads normally, proxy routes correctly.

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "feat: complete marketing site — landing page, features, pricing, comparisons, blog, SEO"
```

---

## Verification Checklist

| Page | URL | Key Checks |
|------|-----|------------|
| Homepage | `/` | Hero split layout, social proof, benefits, how-it-works, screenshots, testimonials, CTA |
| Features | `/features` | Feature grid by category, icons, CTA to pricing |
| Pricing | `/pricing` | Dynamic packages from DB with bullets, FAQ accordion, FAQPage schema |
| Compare Overview | `/compare` | Multi-column table, links to individual pages |
| vs OpenDental | `/compare/opendental` | H1 with keyword, verdict, table, differences, FAQ, migration CTA |
| vs Dentrix | `/compare/dentrix` | Same template, Dentrix-specific data |
| vs Curve Dental | `/compare/curve-dental` | Same template, Curve-specific data |
| Blog Listing | `/blog` | Post cards with date, reading time |
| Blog Post | `/blog/[slug]` | Rendered markdown, Article schema, CTA |
| Sitemap | `/sitemap.xml` | All pages listed |
| Robots | `/robots.txt` | Correct rules |
| Admin | `app.lvh.me:3000/admin` | Still works, not broken by proxy change |
