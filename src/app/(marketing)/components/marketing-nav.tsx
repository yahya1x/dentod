'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { Menu, X, ChevronDown } from 'lucide-react'

const compareItems = [
  { label: 'vs OpenDental', href: '/compare/opendental' },
  { label: 'vs Dentrix', href: '/compare/dentrix' },
  { label: 'vs Curve Dental', href: '/compare/curve-dental' },
  { label: 'See All', href: '/compare' },
]

const navLinks = [
  { label: 'Features', href: '/features' },
  { label: 'Solutions', href: '/solutions' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
  { label: 'Help', href: '/help' },
  { label: 'Contact', href: '/contact' },
]

export function MarketingNav() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)
  const compareTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const compareRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return () => {
      if (compareTimeout.current) clearTimeout(compareTimeout.current)
    }
  }, [])

  function openCompare() {
    if (compareTimeout.current) clearTimeout(compareTimeout.current)
    setCompareOpen(true)
  }

  function closeCompare() {
    compareTimeout.current = setTimeout(() => setCompareOpen(false), 150)
  }

  return (
    <header
      className="sticky top-0 z-50 border-b border-slate-200/60 bg-white/80 backdrop-blur-lg"
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-3 md:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center">
          <Image
            src="/logo-transparent.png"
            alt="DentoD"
            width={120}
            height={34}
            className="h-8 w-auto"
            priority
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          <Link
            href="/features"
            className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            Features
          </Link>

          <Link
            href="/solutions"
            className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            Solutions
          </Link>

          {/* Compare dropdown */}
          <div
            ref={compareRef}
            className="relative"
            onMouseEnter={openCompare}
            onMouseLeave={closeCompare}
          >
            <button
              className={cn(
                'flex items-center gap-1 rounded-lg px-3.5 py-2 text-[14px] font-medium transition-colors',
                compareOpen
                  ? 'bg-slate-50 text-slate-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              Compare
              <ChevronDown
                size={14}
                className={cn(
                  'transition-transform duration-200',
                  compareOpen && 'rotate-180'
                )}
              />
            </button>

            <div
              className={cn(
                'absolute left-1/2 top-full z-50 mt-1 w-48 -translate-x-1/2 rounded-xl border border-slate-200/60 bg-white p-1.5 transition-all duration-200',
                compareOpen
                  ? 'pointer-events-auto translate-y-0 opacity-100'
                  : 'pointer-events-none -translate-y-1 opacity-0'
              )}
              style={{
                boxShadow:
                  '0 4px 24px -4px rgba(0,0,0,0.08), 0 2px 8px -2px rgba(0,0,0,0.04)',
              }}
              onMouseEnter={openCompare}
              onMouseLeave={closeCompare}
            >
              {compareItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block rounded-lg px-3 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-700"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <Link
            href="/pricing"
            className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            Pricing
          </Link>
          <Link
            href="/blog"
            className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            Blog
          </Link>
          <Link
            href="/help"
            className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            Help
          </Link>
          <Link
            href="/contact"
            className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            Contact
          </Link>
        </nav>

        {/* Desktop CTA */}
        <div className="hidden items-center gap-3 md:flex">
          <a
            href="https://calendar.app.google/QEHxdXGx6biwX8gz9"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-teal-600 px-4 py-2 text-[14px] font-semibold text-white transition-all hover:bg-teal-700 hover:shadow-md"
            style={{
              boxShadow: '0 1px 3px 0 rgba(20,184,166,0.3)',
            }}
          >
            Book a Demo
          </a>
        </div>

        {/* Mobile toggle */}
        <button
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile menu */}
      <div
        className={cn(
          'overflow-hidden border-t border-slate-100 bg-white transition-all duration-300 md:hidden',
          mobileOpen ? 'max-h-[400px] opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <div className="mx-auto max-w-[1200px] space-y-1 px-5 py-3">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="block rounded-lg px-3 py-2.5 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </Link>
          ))}

          {/* Mobile compare sub-items */}
          <div className="pl-3">
            <span className="block px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
              Compare
            </span>
            {compareItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-lg px-3 py-2 text-[13px] font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-3">
            <a
              href="https://calendar.app.google/QEHxdXGx6biwX8gz9"
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl bg-teal-600 px-4 py-2.5 text-center text-[14px] font-semibold text-white transition-colors hover:bg-teal-700"
              onClick={() => setMobileOpen(false)}
            >
              Book a Demo
            </a>
          </div>
        </div>
      </div>
    </header>
  )
}
