import type { CompetitorData } from './types'

export const dentrix: CompetitorData = {
  slug: 'dentrix',
  name: 'Dentrix',
  fullName: 'Dentrix by Henry Schein',
  tagline: 'The flexible, cloud-native alternative to Dentrix — no annual contracts, no add-on fees, just great dental software.',
  verdict: [
    'DentoD is cloud-native from day one — Dentrix Ascend is a separate, more expensive product bolt-on to their legacy desktop platform.',
    'No annual contracts or lock-in — start or stop your DentoD subscription any month.',
    'Online booking, automated reminders, and patient communications are included in every plan — not sold as paid add-ons.',
  ],
  features: [
    {
      category: 'Infrastructure',
      items: [
        { feature: 'Cloud-Based', dentod: true, competitor: 'Ascend only (separate product)' },
        { feature: 'Setup Time', dentod: '5 minutes', competitor: 'Days to weeks' },
        { feature: 'Mobile Access', dentod: true, competitor: 'Ascend only' },
        { feature: 'Automatic Updates', dentod: true, competitor: 'Manual (desktop)' },
        { feature: 'Annual Contract Required', dentod: false, competitor: true },
      ],
    },
    {
      category: 'Patient Experience',
      items: [
        { feature: 'Online Booking Portal', dentod: 'Included', competitor: 'Paid add-on' },
        { feature: 'Automated Reminders', dentod: 'Included', competitor: 'Paid add-on' },
        { feature: 'White-Label Branding', dentod: true, competitor: false },
        { feature: 'Patient Portal', dentod: true, competitor: 'Available' },
        { feature: 'Pre-Visit Intake Forms', dentod: true, competitor: 'Paid add-on' },
      ],
    },
    {
      category: 'Clinical',
      items: [
        { feature: 'Dental Charting', dentod: 'FDI (5-surface)', competitor: 'Full charting' },
        { feature: 'Treatment Plans', dentod: true, competitor: true },
        { feature: 'Prescriptions', dentod: true, competitor: true },
        { feature: 'X-Ray Management', dentod: 'Built-in uploads', competitor: 'Imaging bridge' },
        { feature: 'Clinical Notes', dentod: true, competitor: true },
      ],
    },
    {
      category: 'Billing',
      items: [
        { feature: 'Invoicing', dentod: true, competitor: true },
        { feature: 'Insurance Claims', dentod: true, competitor: 'Deep integration' },
        { feature: 'Financial Reports', dentod: true, competitor: 'Extensive' },
        { feature: 'Payment Recording', dentod: true, competitor: true },
      ],
    },
    {
      category: 'Pricing & Flexibility',
      items: [
        { feature: 'Monthly Billing', dentod: true, competitor: false },
        { feature: 'No Long-Term Contract', dentod: true, competitor: false },
        { feature: 'All Features Included', dentod: true, competitor: false },
        { feature: 'Starting Price', dentod: '$29/month', competitor: '$400+/month' },
      ],
    },
  ],
  differences: [
    {
      title: 'Contract: Annual Lock-In vs Monthly Flexibility',
      description: 'Dentrix requires an annual contract — you are locked in for 12 months whether the product works for you or not. DentoD is month-to-month. Cancel any time, no questions asked.',
    },
    {
      title: 'Cloud: Ascend is a Separate Product vs Truly Cloud-Native',
      description: 'Dentrix\'s cloud offering (Ascend) is a completely separate product from their legacy desktop platform, with different pricing and a different feature set. DentoD was built cloud-first from day one — there is no "legacy mode."',
    },
    {
      title: 'Learning Curve: Steep Training vs Intuitive Interface',
      description: 'Dentrix is notoriously complex — most practices require formal training and a dedicated IT resource. DentoD is designed to be intuitive, and new staff can be onboarded in hours without any formal training program.',
    },
    {
      title: 'Pricing: Add-On Fees vs All-Inclusive',
      description: 'Dentrix charges separately for patient communication tools, online booking, and many advanced features. DentoD includes all of these in every plan. What you see on the pricing page is what you pay.',
    },
  ],
  competitorPricing: '~$400-600/month + annual contract + add-on fees for patient communication, online booking, and advanced features.',
  faqs: [
    {
      question: 'Can I migrate my data from Dentrix to DentoD?',
      answer: 'While there is no automated Dentrix migration tool, our onboarding team can guide you through transitioning your active patient records and appointment history to DentoD.',
    },
    {
      question: 'Does DentoD have feature parity with Dentrix?',
      answer: 'DentoD covers the core workflows every dental clinic needs — scheduling, charting, billing, and patient communication. Dentrix has deeper insurance billing features built for large US practices, while DentoD is optimized for modern clinics that want simplicity and speed.',
    },
    {
      question: 'How long does it take to train staff on DentoD vs Dentrix?',
      answer: 'Dentrix typically requires formal training sessions and a learning period of several weeks. DentoD\'s interface is designed to be intuitive — most staff members are comfortable within a day of use.',
    },
    {
      question: 'How much does DentoD cost compared to Dentrix?',
      answer: 'Dentrix starts at around $400-600/month plus add-on fees and an annual contract. DentoD starts at $29/month with everything included and no long-term commitment required.',
    },
  ],
}
