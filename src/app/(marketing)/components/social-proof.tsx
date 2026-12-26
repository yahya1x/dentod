const stats = [
  { value: '50+', label: 'Clinics' },
  { value: '10,000+', label: 'Appointments' },
  { value: '25,000+', label: 'Patients' },
]

export function SocialProof() {
  return (
    <section className="border-y border-slate-200/60 bg-slate-50/70">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-center gap-8 px-5 py-8 md:flex-row md:gap-16 md:px-8 md:py-10">
        {stats.map((stat, i) => (
          <div key={stat.label} className="flex items-center gap-8">
            {i > 0 && (
              <div className="hidden h-8 w-px bg-slate-200/80 md:block" />
            )}
            <div className="text-center md:ml-8 first:md:ml-0">
              <div className="text-2xl font-bold tracking-tight text-slate-900">
                {stat.value}
              </div>
              <div className="mt-0.5 text-sm text-slate-500">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
