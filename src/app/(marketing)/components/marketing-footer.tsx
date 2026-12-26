import Link from 'next/link'
import Image from 'next/image'

const columns = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '/features' },
      { label: 'Solutions', href: '/solutions' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Benefits', href: '/benefits' },
      { label: 'Compare', href: '/compare' },
    ],
  },
  {
    title: 'Solutions',
    links: [
      { label: 'Online Booking', href: '/solutions/online-booking' },
      { label: 'Patient Portal', href: '/solutions/patient-portal' },
      { label: 'Dental Charting', href: '/solutions/dental-charting' },
      { label: 'Billing & Invoicing', href: '/solutions/billing-and-invoicing' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'Help Center', href: '/help' },
      { label: 'FAQ', href: '/faq' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
  },
]

export function MarketingFooter() {
  return (
    <footer className="border-t border-slate-200/60 bg-slate-50/50">
      <div className="mx-auto max-w-[1200px] px-5 py-12 md:px-8 md:py-16">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 md:gap-12">
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                {col.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[13px] font-medium text-slate-500 transition-colors hover:text-slate-900"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-slate-200/60 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="flex items-center">
            <Image
              src="/logo-transparent.png"
              alt="DentoD"
              width={100}
              height={29}
              className="h-7 w-auto"
            />
          </Link>
          <div className="flex flex-col gap-1 sm:items-end">
            <p className="text-[12px] text-slate-400">
              &copy; {new Date().getFullYear()} DentoD. All rights reserved.
            </p>
            <p className="text-[12px] text-slate-400">
              A product owned &amp; operated by{' '}
              <a
                href="https://www.datazoro.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-slate-500 transition-colors hover:text-teal-600"
              >
                DataZoro
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
