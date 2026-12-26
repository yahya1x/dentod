# DentoD Landing Page & Marketing Site — Design Spec

**Date:** 2026-06-01
**Status:** Approved for implementation planning

---

## 1. Overview

A marketing website for DentoD that lives at the root domain (`dentod.com`). Includes a punchy homepage, feature breakdown, dynamic pricing, competitor comparison pages (SEO-optimized), testimonials, and a blog. All pages are server-side rendered for SEO and AI engine discoverability.

**Hero tagline:** "Your Clinic. Your Brand. Zero Hassle."
**SEO subtitle:** "The #1 OpenDental & Dentrix Alternative"

---

## 2. Architecture

### Routing

The proxy (`src/proxy.ts`) already routes `app.dentod.com` to admin and `*.dentod.com` to tenant routes. Non-subdomain requests to the root domain serve the marketing site.

Marketing pages use a route group to share layout without affecting URL structure:

```
src/app/(marketing)/
├── layout.tsx              — Shared nav + footer, metadata defaults
├── page.tsx                — Homepage
├── features/page.tsx       — Full feature breakdown
├── pricing/page.tsx        — Dynamic pricing from DB
├── compare/
│   ├── page.tsx            — Overview: DentoD vs All competitors
│   ├── opendental/page.tsx — DentoD vs OpenDental
│   ├── dentrix/page.tsx    — DentoD vs Dentrix
│   └── curve-dental/page.tsx — DentoD vs Curve Dental
├── blog/
│   ├── page.tsx            — Blog listing
│   └── [slug]/page.tsx     — Individual blog post
└── components/             — Marketing-specific components (co-located)
```

### Data Fetching

- **Pricing:** Fetched server-side from `public.packages` + `public.package_modules` + `public.modules` tables. Dynamic, 3-4 packages rendered at build/request time.
- **Blog posts:** Stored as markdown files in `content/blog/` with frontmatter (title, date, description, slug, tags). Parsed server-side with gray-matter + remark.
- **Testimonials:** Hardcoded in a data file initially (`src/data/testimonials.ts`). Can be moved to DB later.
- **Comparison data:** Hardcoded per competitor in data files (`src/data/comparisons/`). Static content optimized for SEO.

### Rendering

All pages are **React Server Components** (no `"use client"` except for interactive elements like mobile nav toggle). This ensures:
- Full HTML in the initial response (SEO)
- AI crawlers see complete content
- Fast TTFB

---

## 3. Homepage (`/`)

**Layout:** Short and punchy. Drives to subpages for details.

### Sections (in order):

#### 3.1 Navigation (sticky)
- Left: DentoD logo
- Center: Features, Pricing, Compare (dropdown with 4 items), Blog
- Right: "Start Free Trial" button (indigo CTA)
- Mobile: Hamburger → slide-out menu
- Sticky with blur backdrop on scroll

#### 3.2 Hero (Split Layout)
- **Left side:**
  - Badge: "✦ #1 OpenDental & Dentrix Alternative" (pill, indigo bg)
  - H1: "Your Clinic. Your Brand. Zero Hassle."
  - Subtitle: "Modern dental practice management software. Your branded clinic portal goes live in under 5 minutes. No servers. No IT team."
  - CTA buttons: "Start Free Trial" (primary) + "Watch Demo" (outline)
  - Trust line: "Free 14-day trial · No credit card required"
- **Right side:**
  - Dashboard screenshot (actual product screenshot)
  - Subtle shadow + border radius treatment
  - Slight rotation/perspective transform for depth

#### 3.3 Social Proof Bar
- Row of trust indicators: "X+ Clinics", "Y+ Appointments Booked", "Z+ Patients Managed"
- Subtle background (slate-50), centered

#### 3.4 Key Benefits (3 cards)
- "Your Brand Everywhere" — Custom subdomain, logo, colors, theme. Patients see your clinic, not our software.
- "Live in 5 Minutes" — Sign up, brand it, go live. No installations, no servers, no waiting.
- "No IT Department Needed" — Cloud-hosted, auto-updates, we handle backups. Focus on dentistry.
- Each card: icon (lucide), title, description. Indigo icon accent.

#### 3.5 How It Works (3 steps)
- Step 1: "Sign Up" — Pick your clinic name and subdomain
- Step 2: "Brand It" — Upload logo, set your colors
- Step 3: "Go Live" — Booking portal, dashboard, patient portal ready
- Horizontal layout on desktop, vertical on mobile. Numbered circles with connector lines.

#### 3.6 Screenshots / What You Get
- 2-3 screenshots showing: Dashboard, Booking Portal, Dental Chart
- Brief caption per screenshot
- Alternating left-right layout or carousel on mobile

#### 3.7 Testimonials
- 3 testimonial cards with quote, name, role, clinic name
- Star rating (optional)
- Card style matching dashboard design (soft shadow, rounded-2xl)

#### 3.8 CTA Banner
- Full-width section with indigo gradient background
- "Ready to modernize your clinic?"
- "Start Free Trial" button (white on indigo)

#### 3.9 Footer
- 4 columns: Product (Features, Pricing, Compare), Company (About, Blog, Contact), Legal (Privacy, Terms), Connect (Email, Social)
- Bottom: "© 2026 DentoD" + logo

---

## 4. Features Page (`/features`)

**H1:** "Everything Your Dental Clinic Needs"

Sections organized by module category:
- **Booking & Scheduling** — Online booking portal, multi-doctor calendar, appointment management
- **Patient Management** — Patient portal, intake forms, dental charting (FDI), treatment plans
- **Clinical Tools** — Clinical notes, prescriptions, X-ray management, post-op instructions
- **Billing & Finance** — Invoicing, payment recording, insurance management, financial reports
- **Branding & Customization** — Custom subdomain, logo, colors, dark/light mode

Each feature: icon, title, description, optional screenshot.

CTA at bottom: "See Pricing →"

---

## 5. Pricing Page (`/pricing`)

**H1:** "Simple, Transparent Pricing"

- Packages fetched dynamically from DB (server-side)
- 3-4 cards rendered in a grid
- Each card: package name, price, list of included modules (with checkmarks), CTA button
- "Professional" (or middle tier) highlighted as "Most Popular"
- Module names resolved from `public.modules` table for display labels

**FAQ Section** below pricing:
- "Can I switch plans?" / "Is there a free trial?" / "How does billing work?" etc.
- FAQ has `FAQPage` schema markup for AI engines

---

## 6. Comparison Pages

### 6.1 Overview (`/compare`)

**H1:** "Best Dental Practice Management Software 2026"

- Intro paragraph explaining the comparison
- Multi-column comparison table: DentoD vs OpenDental vs Dentrix vs Curve Dental
- Rows: Cloud-based, Online Booking, Patient Portal, Dental Charting, Mobile Access, Pricing Model, Setup Time, White-Label Branding, etc.
- Checkmarks/X marks, DentoD column highlighted
- Links to individual comparison pages at bottom

### 6.2 Individual Comparison Pages (`/compare/[competitor]`)

Each follows the same template. Example for OpenDental:

**H1:** "DentoD vs OpenDental: The Modern Alternative for Dental Clinics"

Sections:
1. **Quick Verdict** — 3 bullet points on why DentoD wins
2. **Side-by-Side Table** — Feature-by-feature comparison with checkmarks
3. **Key Differences** — 4-5 detailed comparison cards (Setup, Cost, Mobile, Branding, Maintenance)
4. **Pricing Comparison** — Their cost breakdown vs DentoD (dynamic pricing from DB)
5. **FAQ** — "Can I migrate from [Competitor]?", "What features does DentoD have that [Competitor] doesn't?" etc. With `FAQPage` schema.
6. **Migration CTA** — "Switch from [Competitor] in 5 minutes. Start your free trial."

### Comparison Data

Stored in `src/data/comparisons/`:
```
opendental.ts   — { name, features, pricing, pros, cons, faqs }
dentrix.ts      — { name, features, pricing, pros, cons, faqs }
curve-dental.ts — { name, features, pricing, pros, cons, faqs }
```

The comparison page template reads the data file + fetches DentoD pricing from DB.

---

## 7. Blog (`/blog`)

### Listing Page (`/blog`)

**H1:** "DentoD Blog — Insights for Modern Dental Clinics"

- Grid of blog post cards (2 columns desktop, 1 mobile)
- Each card: title, date, description, reading time, tags
- Sorted by date (newest first)

### Post Page (`/blog/[slug]`)

- Markdown rendered to HTML (gray-matter + remark/rehype)
- Prose styling (Tailwind typography or custom)
- Table of contents (optional, for long posts)
- Author, date, reading time at top
- Related posts at bottom
- CTA banner below post

### Content Storage

Blog posts stored as `.md` files in `content/blog/`:
```
content/blog/
├── why-switch-from-opendental.md
├── dental-clinic-software-comparison-2026.md
├── how-to-choose-dental-practice-management.md
└── ...
```

Frontmatter:
```yaml
---
title: "Why Clinics Are Switching from OpenDental to DentoD"
description: "A comparison of OpenDental vs DentoD..."
date: "2026-06-01"
tags: ["comparison", "opendental"]
author: "DentoD Team"
---
```

Initial blog posts (3-5) will target SEO keywords:
- "OpenDental alternative 2026"
- "best dental software for small clinics"
- "dental practice management software comparison"
- "how to choose dental clinic software"

---

## 8. SEO Strategy

### Meta Tags (per page)

Every page has dynamic `metadata` export:
- `title`: Keyword-rich, under 60 chars
- `description`: Compelling, under 160 chars
- `openGraph`: title, description, image, url
- `twitter`: card, title, description, image

Example titles:
- Homepage: "DentoD — Modern Dental Clinic Software | Your Brand, Zero Hassle"
- Pricing: "DentoD Pricing — Simple Plans for Every Dental Clinic"
- Compare OpenDental: "DentoD vs OpenDental — The Best Alternative in 2026"
- Blog: Dynamic from frontmatter

### Structured Data (Schema.org)

- **Homepage:** `SoftwareApplication` + `Organization`
- **Pricing:** `Product` with `offers` array (one per package)
- **Compare pages:** `FAQPage` for FAQ sections
- **Blog posts:** `Article` with author, datePublished, description

Structured data injected via `<script type="application/ld+json">` in page components.

### AI Engine Optimization (AEO)

- FAQ sections with clear Q&A format (AI engines pull these)
- Factual comparison statements ("DentoD includes online booking at no extra cost, while OpenDental charges for eServices")
- "What is DentoD?" section on homepage for AI knowledge graphs
- Pricing rendered as text (not images) so AI can parse

### Technical SEO

- Server-side rendering (full HTML response)
- `sitemap.xml` auto-generated by Next.js (`src/app/sitemap.ts`)
- `robots.txt` allowing all crawlers
- Canonical URLs on all pages
- Internal linking: compare pages link to each other, pricing, features
- Image alt text on all screenshots
- Semantic HTML: proper heading hierarchy (one H1 per page)

---

## 9. Styling

Matches existing dashboard design language:

- **Font:** Outfit (loaded from Google Fonts, already in root layout)
- **Colors:** OKLCH system, indigo primary (`oklch(0.541 0.281 275)`), slate grays
- **Shadows:** Soft (`0 1px 3px 0 rgba(0,0,0,0.04)`)
- **Border radius:** `rounded-2xl` for cards, `rounded-xl` for smaller elements
- **Borders:** `border-slate-200/60`
- **Max width:** 1200px content area, centered
- **Responsive:** Mobile-first, breakpoints at sm/md/lg
- **Theme:** Light only (marketing pages don't need dark mode)
- **Icons:** lucide-react (already installed)

### Marketing-Specific Styles

- Hero gradient: `bg-gradient-to-br from-slate-50 to-indigo-50/30`
- CTA banner: `bg-gradient-to-r from-indigo-600 to-indigo-700`
- Comparison highlight: DentoD column gets `bg-indigo-50/50` background
- Feature cards: hover lift effect (`hover:-translate-y-1 transition-transform`)

---

## 10. Components

```
src/app/(marketing)/components/
├── marketing-nav.tsx       — Sticky navigation with mobile menu
├── marketing-footer.tsx    — 4-column footer
├── hero-section.tsx        — Split layout: text + screenshot
├── social-proof.tsx        — Trust indicators bar
├── benefits-grid.tsx       — 3 benefit cards
├── how-it-works.tsx        — 3-step numbered flow
├── screenshot-showcase.tsx — Product screenshots with captions
├── testimonials.tsx        — Testimonial cards
├── cta-banner.tsx          — Reusable gradient CTA section
├── comparison-table.tsx    — Reusable feature comparison table
├── pricing-cards.tsx       — Dynamic pricing from DB
├── faq-section.tsx         — Expandable FAQ with schema markup
└── blog-card.tsx           — Blog post preview card
```

---

## 11. Data Files

```
src/data/
├── testimonials.ts         — Array of { quote, name, role, clinic }
├── benefits.ts             — Array of { icon, title, description }
├── how-it-works.ts         — Array of { step, title, description }
└── comparisons/
    ├── types.ts            — Shared TypeScript types
    ├── opendental.ts       — OpenDental comparison data
    ├── dentrix.ts          — Dentrix comparison data
    └── curve-dental.ts     — Curve Dental comparison data

content/blog/
├── why-switch-from-opendental.md
├── dental-software-comparison-2026.md
├── how-to-choose-dental-practice-management.md
└── benefits-of-cloud-dental-software.md
```

---

## 12. Proxy Changes

The proxy (`src/proxy.ts`) needs a small update:
- Requests to the root domain (no subdomain, not `app.*`) should pass through to the marketing route group
- Currently the root redirects based on context. The marketing layout should be the default for non-subdomain, non-admin requests.

---

## 13. Dependencies

New dependencies needed:
- `gray-matter` — Parse markdown frontmatter for blog
- `remark` + `remark-html` (or `next-mdx-remote`) — Render markdown to HTML

No other new dependencies. Everything else (Tailwind, lucide, shadcn components) is already installed.

---

## 14. Verification Plan

1. **Homepage:** Visit `localhost:3000` — should show landing page with all sections, dynamic pricing loaded
2. **Features:** `/features` — full feature breakdown renders
3. **Pricing:** `/pricing` — packages from DB render correctly, FAQ expands
4. **Compare pages:** `/compare`, `/compare/opendental`, `/compare/dentrix`, `/compare/curve-dental` — all render with proper H1, tables, FAQs
5. **Blog:** `/blog` — listing shows posts, `/blog/[slug]` renders markdown
6. **SEO check:** View page source — confirm SSR HTML, meta tags, structured data JSON-LD
7. **Mobile:** Resize browser — responsive nav, stacked layouts, readable text
8. **Lighthouse:** Run audit — target 90+ performance, 100 SEO, 100 accessibility
9. **Admin still works:** `app.localhost:3000/admin` — proxy still routes correctly
10. **Tenant still works:** `test.localhost:3000` — tenant routes unaffected
