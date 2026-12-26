import Image from 'next/image'
import { cn } from '@/lib/utils'

const showcases = [
  {
    title: 'Powerful Dashboard',
    description:
      'Track appointments, patients, revenue at a glance. Real-time stats that keep you in control.',
    mockup: 'dashboard',
  },
  {
    title: 'Online Booking Portal',
    description:
      'Patients book 24/7 from any device. Branded with your clinic name, logo, and colors.',
    mockup: 'booking',
  },
  {
    title: 'Dental Charting',
    description:
      'Full FDI chart with 5-surface detail. Rapid entry, treatment tracking, clinical notes.',
    mockup: 'charting',
  },
]

function MockupFrame({
  variant,
}: {
  variant: 'dashboard' | 'booking' | 'charting'
}) {
  return (
    <div
      className="rounded-2xl border border-slate-200/60 bg-white overflow-hidden"
      style={{
        boxShadow:
          '0 4px 24px -4px rgba(0,0,0,0.06), 0 1px 4px -1px rgba(0,0,0,0.03)',
      }}
    >
      {/* Mini chrome */}
      <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50/60 px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-red-300" />
        <span className="h-2 w-2 rounded-full bg-amber-300" />
        <span className="h-2 w-2 rounded-full bg-emerald-300" />
      </div>

      {variant === 'dashboard' && (
        <Image src="/Patients.png" alt="Patients dashboard" width={1280} height={800} className="w-full h-auto" />
      )}
      {variant === 'booking' && (
        <Image src="/Booking-portal.png" alt="Booking portal" width={1280} height={800} className="w-full h-auto" />
      )}
      {variant === 'charting' && (
        <Image src="/Dental-Charting.png" alt="Dental charting" width={1280} height={800} className="w-full h-auto" />
      )}
    </div>
  )
}

export function ScreenshotShowcase() {
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-300 px-5 md:px-8">
        <div className="mb-10 text-center md:mb-14">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            See What You Get
          </h2>
          <p className="mt-3 text-[14px] text-slate-500">
            Built for dental teams, designed to impress patients.
          </p>
        </div>

        <div className="space-y-16 md:space-y-24">
          {showcases.map((item, i) => {
            const reversed = i % 2 === 1
            return (
              <div
                key={item.title}
                className={cn(
                  'flex flex-col items-center gap-8 md:flex-row md:gap-12 lg:gap-16',
                  reversed && 'md:flex-row-reverse'
                )}
              >
                {/* Text */}
                <div className="flex-1 space-y-3 text-center md:text-left">
                  <h3 className="text-xl font-bold tracking-tight text-slate-900 md:text-2xl">
                    {item.title}
                  </h3>
                  <p className="max-w-sm text-[14px] leading-relaxed text-slate-500 md:max-w-md">
                    {item.description}
                  </p>
                </div>

                {/* Mockup */}
                <div className="flex-1 min-w-0 w-full max-w-md md:max-w-none">
                  <MockupFrame
                    variant={item.mockup as 'dashboard' | 'booking' | 'charting'}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
