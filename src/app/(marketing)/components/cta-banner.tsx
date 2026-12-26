export function CtaBanner() {
  return (
    <section className="px-5 py-16 md:px-8 md:py-24">
      <div
        className="relative mx-auto max-w-[1200px] overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 to-teal-700 px-8 py-12 text-center md:py-16"
        style={{
          boxShadow: '0 4px 16px -2px rgba(20,184,166,0.3)',
        }}
      >
        {/* Decorative circles */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-white/5" />

        <div className="relative z-10 space-y-5">
          <h2 className="text-2xl font-bold text-white md:text-3xl">
            Ready to modernize your clinic?
          </h2>
          <a
            href="https://calendar.app.google/QEHxdXGx6biwX8gz9"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-xl bg-white px-6 py-3 text-[14px] font-semibold text-teal-600 transition-all hover:bg-teal-50 hover:shadow-lg"
          >
            Book a Demo
          </a>
        </div>
      </div>
    </section>
  )
}
