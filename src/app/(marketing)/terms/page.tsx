import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Terms of Service — DentoD',
  description: 'DentoD terms of service. Read the terms and conditions for using our dental practice management platform.',
}

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#f8f9fc]">
      <section className="pt-20 pb-16">
        <div className="mx-auto max-w-[700px] px-5 md:px-8">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">Terms of Service</h1>
          <p className="mt-2 text-[13px] text-slate-400">Last updated: June 1, 2026</p>

          <div className="mt-10 space-y-8 text-[14px] leading-relaxed text-slate-600">
            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">1. Acceptance of Terms</h2>
              <p>
                By accessing or using DentoD (&quot;the Service&quot;), you agree to be bound by these
                Terms of Service. If you do not agree to these terms, do not use the Service.
                These terms apply to all users, including clinic administrators, staff members,
                and patients accessing clinic portals.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">2. Description of Service</h2>
              <p>
                DentoD is a cloud-based dental practice management platform that provides clinic
                branding, appointment scheduling, patient management, dental charting, billing,
                and related tools. Each clinic receives a branded subdomain portal managed
                through the DentoD platform.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">3. Account Responsibilities</h2>
              <p>You are responsible for:</p>
              <ul className="mt-2 list-disc pl-5 space-y-1.5">
                <li>Maintaining the confidentiality of your account credentials</li>
                <li>All activities that occur under your account</li>
                <li>Ensuring that patient data entered complies with applicable healthcare regulations</li>
                <li>Notifying us immediately of any unauthorized use of your account</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">4. Acceptable Use</h2>
              <p>You agree not to:</p>
              <ul className="mt-2 list-disc pl-5 space-y-1.5">
                <li>Use the Service for any unlawful purpose</li>
                <li>Attempt to gain unauthorized access to other accounts or systems</li>
                <li>Interfere with or disrupt the Service or its infrastructure</li>
                <li>Upload malicious code, viruses, or harmful content</li>
                <li>Resell or redistribute the Service without written permission</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">5. Data Ownership</h2>
              <p>
                You retain full ownership of all data you enter into DentoD, including patient
                records, appointment data, and billing information. We do not claim ownership
                of your content. You may export your data at any time. Upon account termination,
                your data will be retained for 30 days before permanent deletion unless otherwise
                requested.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">6. Payment and Billing</h2>
              <p>
                Paid plans are billed on a monthly basis. Prices are subject to change with
                30 days written notice. Failure to pay may result in service suspension.
                Refunds are handled on a case-by-case basis. No refunds are provided for
                partial months of service.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">7. Service Availability</h2>
              <p>
                We strive to maintain 99.9% uptime but do not guarantee uninterrupted service.
                Scheduled maintenance windows will be communicated in advance. We are not liable
                for downtime caused by factors outside our control, including internet outages,
                force majeure events, or third-party service failures.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">8. Limitation of Liability</h2>
              <p>
                To the maximum extent permitted by law, DentoD shall not be liable for any
                indirect, incidental, special, consequential, or punitive damages resulting from
                your use of the Service. Our total liability shall not exceed the amount paid by
                you in the twelve months preceding the claim.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">9. Termination</h2>
              <p>
                Either party may terminate the agreement at any time. You may cancel your
                account through your dashboard settings or by contacting support. We reserve
                the right to suspend or terminate accounts that violate these terms, with or
                without notice.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">10. Changes to Terms</h2>
              <p>
                We may modify these terms at any time. Material changes will be communicated
                via email or through the Service. Continued use of the Service after changes
                constitutes acceptance of the updated terms.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">11. Contact</h2>
              <p>
                For questions about these terms, contact us at{' '}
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
