import { Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PricingCardsProps {
  packages: {
    id: string
    name: string
    description: string | null
    price: any // Prisma Decimal
    discountPrice: any // Prisma Decimal or null
    billingPeriod: string
    isPopular: boolean
    bullets: {
      id: string
      text: string
      included: boolean
      sortOrder: number
    }[]
  }[]
}

export function PricingCards({ packages }: PricingCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-3 mt-10">
      {packages.map((pkg) => {
        const hasDiscount = pkg.discountPrice != null
        const displayPrice = hasDiscount
          ? Number(pkg.discountPrice)
          : Number(pkg.price)
        const originalPrice = hasDiscount ? Number(pkg.price) : null

        return (
          <div
            key={pkg.id}
            className={cn(
              'relative bg-white rounded-2xl p-6 border border-slate-200/60',
              pkg.isPopular && 'border-teal-200'
            )}
            style={{
              boxShadow: pkg.isPopular
                ? '0 4px 16px -2px rgba(20,184,166,0.12), 0 2px 4px -1px rgba(0,0,0,0.04)'
                : '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)',
            }}
          >
            {pkg.isPopular && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-teal-600 text-white text-xs px-3 py-1 rounded-full whitespace-nowrap">
                Most Popular
              </span>
            )}

            <div className="space-y-4">
              {/* Name */}
              <h3 className="text-lg font-semibold text-slate-900">{pkg.name}</h3>

              {/* Price */}
              <div className="flex items-end gap-2">
                {originalPrice != null && (
                  <span className="text-base text-slate-400 line-through mb-1">
                    ${originalPrice}
                  </span>
                )}
                <span className="text-4xl font-bold text-slate-900">
                  ${displayPrice}
                </span>
                <span className="text-sm text-slate-500 mb-1">/mo</span>
              </div>

              {/* Description */}
              {pkg.description && (
                <p className="text-[13px] text-slate-500">{pkg.description}</p>
              )}

              {/* Bullets */}
              <ul className="space-y-2 pt-2">
                {pkg.bullets.map((bullet) => (
                  <li key={bullet.id} className="flex items-start gap-2">
                    {bullet.included ? (
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                        aria-hidden="true"
                      />
                    ) : (
                      <X
                        className="mt-0.5 h-4 w-4 shrink-0 text-slate-300"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={cn(
                        'text-[13px]',
                        bullet.included ? 'text-slate-700' : 'text-slate-400'
                      )}
                    >
                      {bullet.text}
                    </span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <div className="pt-4">
                <a
                  href="https://calendar.app.google/QEHxdXGx6biwX8gz9"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'block w-full rounded-xl px-4 py-2.5 text-center text-[14px] font-semibold transition-all',
                    pkg.isPopular
                      ? 'bg-teal-600 text-white hover:bg-teal-700'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  )}
                >
                  Book a Demo
                </a>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
