import type { CompetitorData } from './types'

export const curveDental: CompetitorData = {
  slug: 'curve-dental',
  name: 'Curve Dental',
  fullName: 'Curve Dental',
  tagline: 'The affordable, white-label alternative to Curve Dental — your brand front and center, at a fraction of the cost.',
  verdict: [
    'Full white-label branding on every plan — Curve Dental shows its own brand to your patients, not yours.',
    'DentoD costs significantly less while including all the same core cloud features.',
    'Schema-per-tenant architecture means your data is fully isolated — not commingled in a shared database.',
  ],
  features: [
    {
      category: 'Infrastructure',
      items: [
        { feature: 'Cloud-Based', dentod: true, competitor: true },
        { feature: 'Mobile Access', dentod: true, competitor: true },
        { feature: 'Automatic Updates', dentod: true, competitor: true },
        { feature: 'Data Isolation', dentod: 'Schema-per-tenant', competitor: 'Shared database' },
        { feature: 'Setup Time', dentod: '5 minutes', competitor: '30-60 minutes' },
      ],
    },
    {
      category: 'Branding & Patient Experience',
      items: [
        { feature: 'White-Label Branding', dentod: true, competitor: false },
        { feature: 'Custom Subdomain', dentod: true, competitor: false },
        { feature: 'Custom Logo & Colors', dentod: true, competitor: 'Limited' },
        { feature: 'Online Booking Portal', dentod: 'Included', competitor: 'Included' },
        { feature: 'Automated Reminders', dentod: 'Included', competitor: 'Included' },
        { feature: 'Pre-Visit Intake Forms', dentod: true, competitor: true },
      ],
    },
    {
      category: 'Clinical',
      items: [
        { feature: 'Dental Charting', dentod: 'FDI (5-surface)', competitor: 'Full charting' },
        { feature: 'Treatment Plans', dentod: true, competitor: true },
        { feature: 'Prescriptions', dentod: true, competitor: true },
        { feature: 'X-Ray Management', dentod: 'Built-in uploads', competitor: 'Built-in' },
        { feature: 'Clinical Notes', dentod: true, competitor: true },
      ],
    },
    {
      category: 'Billing',
      items: [
        { feature: 'Invoicing', dentod: true, competitor: true },
        { feature: 'Insurance Claims', dentod: true, competitor: true },
        { feature: 'Financial Reports', dentod: true, competitor: true },
        { feature: 'Payment Recording', dentod: true, competitor: true },
      ],
    },
    {
      category: 'Pricing',
      items: [
        { feature: 'Starting Price', dentod: '$29/month', competitor: '$350+/month' },
        { feature: 'No Annual Contract', dentod: true, competitor: false },
        { feature: 'Transparent Pricing', dentod: true, competitor: false },
      ],
    },
  ],
  differences: [
    {
      title: 'Branding: Generic vs White-Label',
      description: 'Curve Dental presents its own brand throughout the patient-facing experience. DentoD gives your clinic a fully branded portal — your subdomain, your logo, your colors. Patients see your brand, not ours.',
    },
    {
      title: 'Cost: Premium Pricing vs Accessible Plans',
      description: 'Curve Dental starts at $350+/month with custom quotes for most features. DentoD starts at $29/month with all core features included. You get a modern cloud platform without the enterprise price tag.',
    },
    {
      title: 'Data Isolation: Shared Database vs Schema-Per-Tenant',
      description: 'Curve Dental stores all clinic data in a shared multi-tenant database. DentoD provisions a dedicated PostgreSQL schema for each clinic — your data is completely isolated, never commingled, easier to audit and export.',
    },
    {
      title: 'Booking Flows: Basic vs Configurable',
      description: 'Curve Dental provides standard online booking. DentoD\'s booking portal supports configurable service types, time slots, and patient intake questions — giving you full control over how patients book appointments.',
    },
  ],
  competitorPricing: '~$350+/month. Contact for quote. Higher cost with fewer branding options.',
  faqs: [
    {
      question: 'Both DentoD and Curve Dental are cloud-based — what is the real difference?',
      answer: 'The biggest differences are branding and cost. Curve Dental does not offer white-label branding — your patients see Curve\'s interface. DentoD makes your clinic\'s brand the center of the experience. DentoD is also significantly more affordable.',
    },
    {
      question: 'Is DentoD as feature-rich as Curve Dental?',
      answer: 'DentoD covers all the core features dental clinics need: scheduling, charting, billing, reminders, and online booking. Curve Dental has been around longer and has more niche features, but most clinics use less than 20% of them.',
    },
    {
      question: 'What does schema-per-tenant mean for my clinic?',
      answer: 'Each DentoD clinic gets its own isolated database schema. This means your patient data is never stored alongside another clinic\'s data, making it easier to comply with data privacy regulations and ensuring true data separation.',
    },
    {
      question: 'Can I switch from Curve Dental to DentoD?',
      answer: 'Yes. Our onboarding team can help you export your data from Curve Dental and set up your DentoD account. Since both platforms are cloud-based, the transition is smoother than migrating from a desktop system.',
    },
  ],
}
