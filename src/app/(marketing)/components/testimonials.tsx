import { testimonials } from '@/data/testimonials'

export function Testimonials() {
  return (
    <section className="bg-slate-50/50 py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <div className="mb-10 text-center md:mb-14">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            Loved by Dental Professionals
          </h2>
          <p className="mt-3 text-[14px] text-slate-500">
            Real feedback from clinics running on DentoD.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="group rounded-2xl border border-slate-200/60 bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:border-slate-300/80"
              style={{
                boxShadow:
                  '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)',
              }}
            >
              <span className="block text-4xl leading-none text-teal-200 select-none">
                &ldquo;
              </span>
              <p className="mt-2 text-[14px] leading-relaxed text-slate-600">
                {t.quote}
              </p>
              <hr className="my-4 border-slate-100" />
              <div>
                <p className="text-[14px] font-semibold text-slate-900">
                  {t.name}
                </p>
                <p className="text-[13px] text-slate-500">
                  {t.role}, {t.clinic}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
