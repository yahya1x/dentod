import Image from 'next/image'

function DashboardShowcase() {
  return (
    <div className="relative mx-auto max-w-[1100px] px-4 sm:px-6">
      {/* Glow effect behind screenshot */}
      <div
        className="absolute -inset-4 sm:-inset-8 rounded-3xl opacity-60 blur-3xl pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 40%, rgba(20,184,166,0.18) 0%, rgba(13,148,136,0.10) 40%, transparent 70%)',
        }}
      />

      {/* Browser frame */}
      <div
        className="relative rounded-xl sm:rounded-2xl overflow-hidden border border-slate-200/80 bg-white"
        style={{
          boxShadow:
            '0 25px 80px -12px rgba(20,184,166,0.18), 0 12px 36px -8px rgba(0,0,0,0.10), 0 0 0 1px rgba(20,184,166,0.05)',
        }}
      >
        {/* Browser chrome */}
        <div className="flex items-center gap-1.5 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-slate-50/60 px-4 py-2.5">
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
          <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
          <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          <div className="ml-4 flex-1 max-w-sm">
            <div className="rounded-md bg-slate-100/80 border border-slate-200/50 px-3 py-1.5 text-[11px] text-slate-400 font-medium tracking-wide">
              yourClinic.dentod.com/dashboard
            </div>
          </div>
        </div>

        <Image
          src="/Dashboard.png"
          alt="DentoD clinic dashboard showing appointments, patient analytics, and revenue tracking"
          width={1280}
          height={800}
          className="w-full h-auto"
          priority
          quality={95}
        />
      </div>

      {/* Reflection/fade at bottom */}
      <div
        className="absolute bottom-0 left-0 right-0 h-24 pointer-events-none rounded-b-2xl"
        style={{
          background: 'linear-gradient(to top, rgba(248,250,252,1) 0%, transparent 100%)',
        }}
      />
    </div>
  )
}

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      {/* Background */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 50% at 50% 0%, rgba(238,242,255,0.6) 0%, transparent 60%), linear-gradient(180deg, white 0%, #f8fafc 100%)',
        }}
      />

      {/* Subtle dot pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage: 'radial-gradient(circle, #14b8a6 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Hero content - stacked layout */}
      <div className="relative mx-auto max-w-[1200px] px-5 pt-16 md:pt-24 lg:pt-28">
        {/* Text - centered */}
        <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-100 bg-teal-50/80 px-4 py-1.5 text-[12px] font-semibold text-teal-600 mb-6">
            <span className="text-teal-400">&#10022;</span>
            #1 OpenDental &amp; Dentrix Alternative
          </span>

          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl md:text-6xl lg:text-[3.8rem]">
            Your Clinic. Your Brand.
            <br />
            <span className="bg-gradient-to-r from-teal-600 via-teal-500 to-teal-400 bg-clip-text text-transparent">
              Zero Hassle.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-lg text-[16px] leading-relaxed text-slate-500 md:text-[17px]">
            Modern dental practice management software. Your branded clinic
            portal goes live in under 5 minutes. No servers. No IT team.
          </p>

          <div className="flex items-center justify-center mt-8">
            <a
              href="https://calendar.app.google/QEHxdXGx6biwX8gz9"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-teal-600 px-7 py-3.5 text-[14px] font-semibold text-white transition-all hover:bg-teal-700 hover:shadow-xl hover:-translate-y-0.5"
              style={{
                boxShadow: '0 4px 14px -3px rgba(20,184,166,0.45)',
              }}
            >
              Book a Demo
            </a>
          </div>
        </div>
      </div>

      {/* Screenshot - full bleed, commanding presence */}
      <div className="relative pb-16 md:pb-24">
        <DashboardShowcase />
      </div>
    </section>
  )
}
