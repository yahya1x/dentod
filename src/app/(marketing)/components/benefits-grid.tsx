import { benefits } from '@/data/benefits'

export function BenefitsGrid() {
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <div className="mb-10 text-center md:mb-14">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            Why Clinics Choose DentoD
          </h2>
          <p className="mt-3 text-[14px] text-slate-500">
            Everything you need, nothing you don&apos;t.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {benefits.map((b) => {
            const Icon = b.icon
            return (
              <div
                key={b.title}
                className="group rounded-2xl border border-slate-200/60 bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:border-slate-300/80"
                style={{
                  boxShadow:
                    '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)',
                }}
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 transition-colors group-hover:bg-teal-100/80">
                  <Icon
                    size={22}
                    className="text-teal-600"
                    strokeWidth={1.5}
                  />
                </div>
                <h3 className="text-[15px] font-semibold text-slate-900">
                  {b.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-slate-500">
                  {b.description}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
