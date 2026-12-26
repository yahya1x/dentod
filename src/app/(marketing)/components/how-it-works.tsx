const steps = [
  {
    num: 1,
    title: 'Sign Up',
    description: 'Pick your clinic name and subdomain.',
  },
  {
    num: 2,
    title: 'Brand It',
    description: 'Upload logo, set your colors.',
  },
  {
    num: 3,
    title: 'Go Live',
    description: 'Booking portal, dashboard, patient portal ready.',
  },
]

export function HowItWorks() {
  return (
    <section className="bg-slate-50/50 py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <div className="mb-10 text-center md:mb-14">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            Go Live in 3 Simple Steps
          </h2>
          <p className="mt-3 text-[14px] text-slate-500">
            From sign-up to live clinic portal in minutes.
          </p>
        </div>

        <div className="relative grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-0">
          {/* Connector line (desktop) */}
          <div className="pointer-events-none absolute left-[calc(16.67%+20px)] right-[calc(16.67%+20px)] top-5 hidden h-px border-t-2 border-dashed border-teal-200 md:block" />

          {steps.map((step) => (
            <div
              key={step.num}
              className="relative flex flex-col items-center text-center"
            >
              <div className="relative z-10 mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 text-[15px] font-bold text-white shadow-sm">
                {step.num}
              </div>
              <h3 className="text-[15px] font-semibold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-1.5 max-w-[220px] text-[14px] leading-relaxed text-slate-500">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
