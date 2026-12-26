import type { Metadata } from 'next'
import { ContactForm } from './contact-form'

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Get in touch with the DentoD team. We are here to help you modernize your dental practice.',
}

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-[#f8f9fc]">
      <section className="pt-20 pb-16">
        <div className="mx-auto max-w-[700px] px-5 md:px-8">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 text-center">
            Get in Touch
          </h1>
          <p className="mt-4 text-center text-[16px] text-slate-500 leading-relaxed">
            Have questions about DentoD? Want to see how it works for your clinic? Reach out and
            we will get back to you within 24 hours.
          </p>

          <div className="mt-12 space-y-8">
            {/* Contact Form */}
            <div className="rounded-2xl border border-slate-200/60 bg-white p-6 md:p-8" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
              <ContactForm />
            </div>

            {/* Email */}
            <div className="rounded-2xl border border-slate-200/60 bg-white p-6 text-center" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
              <h2 className="text-lg font-semibold text-slate-900">Email Us</h2>
              <p className="mt-2 text-[14px] text-slate-500">For general inquiries, support, or partnership opportunities.</p>
              <a
                href="mailto:apricopt@gmail.com"
                className="mt-4 inline-block text-[15px] font-semibold text-teal-600 hover:text-teal-700 transition-colors"
              >
                apricopt@gmail.com
              </a>
            </div>

            {/* Book a Demo */}
            <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-6 text-center" style={{ boxShadow: '0 1px 3px 0 rgba(20,184,166,0.08)' }}>
              <h2 className="text-lg font-semibold text-slate-900">Book a Demo</h2>
              <p className="mt-2 text-[14px] text-slate-500">See DentoD in action with a personalized walkthrough for your clinic.</p>
              <a
                href="https://calendar.app.google/QEHxdXGx6biwX8gz9"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block rounded-xl bg-teal-600 px-6 py-2.5 text-[14px] font-semibold text-white transition-all hover:bg-teal-700 hover:shadow-md"
              >
                Schedule a Call
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
