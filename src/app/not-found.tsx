import Link from 'next/link'
import { MarketingNav } from './(marketing)/components/marketing-nav'
import { MarketingFooter } from './(marketing)/components/marketing-footer'

export default function NotFound() {
  return (
    <>
      <MarketingNav />

      <main className="relative overflow-hidden">
        {/* Background gradient — matches hero */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(238,242,255,0.5) 0%, transparent 70%), linear-gradient(180deg, white 0%, rgba(238,242,255,0.3) 100%)',
          }}
        />

        {/* Decorative grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #6366f1 1px, transparent 1px), linear-gradient(to bottom, #6366f1 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative mx-auto flex min-h-[calc(100vh-140px)] max-w-[1200px] flex-col items-center justify-center gap-8 px-5 py-24 text-center md:px-8">

          {/* Tooth icon made from CSS */}
          <div
            className="flex h-20 w-20 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-300"
            style={{ boxShadow: '0 0 0 8px rgba(99,102,241,0.06)' }}
          >
            <svg
              viewBox="0 0 48 48"
              fill="none"
              className="h-10 w-10"
              aria-hidden="true"
            >
              <path
                d="M24 4C18 4 10 8 10 17c0 5 2 8 3 11l2 14c.4 1.6 1.8 2 3 1.6L20 40c.8-4 2-7 4-7s3.2 3 4 7l2 3.6c1.2.4 2.6-.4 3-1.6l2-14c1-3 3-6 3-11 0-9-8-13-14-13Z"
                fill="currentColor"
                opacity="0.3"
              />
              <path
                d="M24 4C18 4 10 8 10 17c0 5 2 8 3 11l2 14c.4 1.6 1.8 2 3 1.6L20 40c.8-4 2-7 4-7s3.2 3 4 7l2 3.6c1.2.4 2.6-.4 3-1.6l2-14c1-3 3-6 3-11 0-9-8-13-14-13Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
                opacity="0.7"
              />
            </svg>
          </div>

          {/* 404 number */}
          <p
            className="text-[6rem] font-bold leading-none tracking-tight md:text-[8rem]"
            style={{
              background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            404
          </p>

          {/* Heading + sub */}
          <div className="space-y-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
              Page not found
            </h1>
            <p className="max-w-sm text-[15px] leading-relaxed text-slate-500">
              The page you&apos;re looking for has moved, been removed, or never
              existed. Let&apos;s get you back on track.
            </p>
          </div>

          {/* CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="rounded-xl bg-indigo-600 px-6 py-3 text-[14px] font-semibold text-white transition-all hover:bg-indigo-700 hover:shadow-lg"
              style={{ boxShadow: '0 2px 8px -2px rgba(99,102,241,0.4)' }}
            >
              Back to Home
            </Link>
            <Link
              href="/features"
              className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-[14px] font-semibold text-slate-700 transition-all hover:border-slate-300 hover:shadow-sm"
            >
              View Features
            </Link>
          </div>

          {/* Quick links */}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] text-slate-400">
            <Link href="/pricing" className="transition-colors hover:text-indigo-600">Pricing</Link>
            <span className="select-none">&middot;</span>
            <Link href="/blog" className="transition-colors hover:text-indigo-600">Blog</Link>
            <span className="select-none">&middot;</span>
            <Link href="/login" className="transition-colors hover:text-indigo-600">Log in</Link>
            <span className="select-none">&middot;</span>
            <Link href="/signup" className="transition-colors hover:text-indigo-600">Start Free Trial</Link>
          </div>
        </div>
      </main>

      <MarketingFooter />
    </>
  )
}
