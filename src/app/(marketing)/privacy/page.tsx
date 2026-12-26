import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy — DentoD',
  description: 'DentoD privacy policy. Learn how we collect, use, and protect your data.',
}

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#f8f9fc]">
      <section className="pt-20 pb-16">
        <div className="mx-auto max-w-[700px] px-5 md:px-8">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">Privacy Policy</h1>
          <p className="mt-2 text-[13px] text-slate-400">Last updated: June 1, 2026</p>

          <div className="mt-10 space-y-8 text-[14px] leading-relaxed text-slate-600">
            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">1. Information We Collect</h2>
              <p>
                When you use DentoD, we collect information you provide directly such as your name,
                email address, clinic name, and billing details. We also collect usage data
                including pages visited, features used, and device information to improve our
                service.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">2. How We Use Your Information</h2>
              <p>We use the information we collect to:</p>
              <ul className="mt-2 list-disc pl-5 space-y-1.5">
                <li>Provide, maintain, and improve DentoD services</li>
                <li>Process transactions and send related information</li>
                <li>Send technical notices, updates, and support messages</li>
                <li>Respond to your comments, questions, and customer service requests</li>
                <li>Monitor and analyze trends, usage, and activities</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">3. Data Storage and Security</h2>
              <p>
                Your data is stored on secure servers with encryption at rest and in transit.
                Patient data entered by clinics is isolated per tenant and never shared across
                accounts. We implement industry-standard security measures including regular
                backups, access controls, and monitoring.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">4. Data Sharing</h2>
              <p>
                We do not sell your personal information. We may share data with third-party
                service providers who assist in operating our platform (e.g., payment processing,
                hosting), but only as necessary to provide our services. These providers are
                contractually obligated to protect your data.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">5. Your Rights</h2>
              <p>You have the right to:</p>
              <ul className="mt-2 list-disc pl-5 space-y-1.5">
                <li>Access, update, or delete your personal information</li>
                <li>Export your clinic data at any time</li>
                <li>Opt out of non-essential communications</li>
                <li>Request a copy of the data we hold about you</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">6. Cookies</h2>
              <p>
                We use essential cookies to keep you logged in and remember your preferences.
                We do not use third-party advertising cookies. Analytics cookies are used only
                to understand how the service is used and can be disabled in your browser settings.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">7. Changes to This Policy</h2>
              <p>
                We may update this policy from time to time. We will notify you of any material
                changes by posting the new policy on this page and updating the &quot;Last updated&quot;
                date.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">8. Contact</h2>
              <p>
                If you have questions about this privacy policy or your data, contact us at{' '}
                <a href="mailto:hello@dentod.com" className="text-teal-600 hover:text-teal-700 font-medium">
                  hello@dentod.com
                </a>.
              </p>
            </section>
          </div>
        </div>
      </section>
    </main>
  )
}
