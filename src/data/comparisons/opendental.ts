import type { CompetitorData } from './types'

export const opendental: CompetitorData = {
  slug: 'opendental',
  name: 'OpenDental',
  fullName: 'OpenDental Software',
  tagline: 'The modern, cloud-based alternative to OpenDental for dental clinics that want simplicity without compromise.',
  verdict: [
    'DentoD is cloud-native — no servers to maintain, no IT overhead, no manual updates.',
    'Online booking and automated reminders are included free, while OpenDental charges extra for eServices.',
    'Full white-label branding (your subdomain, logo, colors) — OpenDental offers no clinic branding.',
  ],
  features: [
    {
      category: 'Infrastructure',
      items: [
        { feature: 'Cloud-Based', dentod: true, competitor: false },
        { feature: 'Setup Time', dentod: '5 minutes', competitor: 'Days (server install)' },
        { feature: 'Mobile Access', dentod: true, competitor: false },
        { feature: 'Automatic Updates', dentod: true, competitor: false },
        { feature: 'Backup Management', dentod: 'Included', competitor: 'Your responsibility' },
      ],
    },
    {
      category: 'Patient Experience',
      items: [
        { feature: 'Online Booking Portal', dentod: 'Included', competitor: 'Extra fee (eServices)' },
        { feature: 'Patient Portal', dentod: true, competitor: 'Limited' },
        { feature: 'Automated Reminders', dentod: 'Included', competitor: 'Extra fee (eServices)' },
        { feature: 'White-Label Branding', dentod: true, competitor: false },
        { feature: 'Pre-Visit Intake Forms', dentod: true, competitor: false },
      ],
    },
    {
      category: 'Clinical',
      items: [
        { feature: 'Dental Charting', dentod: 'FDI (5-surface)', competitor: 'FDI + Universal' },
        { feature: 'Treatment Plans', dentod: true, competitor: true },
        { feature: 'Prescriptions', dentod: true, competitor: 'eRx integration' },
        { feature: 'X-Ray Management', dentod: 'Built-in uploads', competitor: 'Bridge to imaging' },
        { feature: 'Clinical Notes', dentod: true, competitor: true },
      ],
    },
    {
      category: 'Billing',
      items: [
        { feature: 'Invoicing', dentod: true, competitor: true },
        { feature: 'Insurance Claims', dentod: true, competitor: 'Deep US integration' },
        { feature: 'Financial Reports', dentod: true, competitor: 'Extensive' },
        { feature: 'Payment Recording', dentod: true, competitor: true },
      ],
    },
  ],
  differences: [
    {
      title: 'Setup: Days vs Minutes',
      description: 'OpenDental requires installing and configuring a Windows server, setting up networking, and ongoing maintenance. DentoD is a web app — sign up, brand it, go live in under 5 minutes.',
    },
    {
      title: 'Cost: Per-Provider vs Per-Clinic',
      description: 'OpenDental charges ~$179/month per provider. A 3-doctor clinic pays $537/month plus server costs and IT support. DentoD charges a flat rate per clinic starting at $29/month.',
    },
    {
      title: 'Mobile: Desktop-Only vs Any Device',
      description: 'OpenDental is a Windows desktop application with no official mobile support. DentoD is fully responsive — check schedules, view patient records, and manage appointments from any phone or tablet.',
    },
    {
      title: 'Branding: Generic vs White-Label',
      description: 'OpenDental shows its own branding to your patients. DentoD gives every clinic a custom subdomain, their own logo and colors, so patients interact with your brand.',
    },
  ],
  competitorPricing: '~$179/month per provider + server costs + IT maintenance. A 3-doctor clinic pays $537+/month before infrastructure.',
  faqs: [
    {
      question: 'Can I migrate my data from OpenDental to DentoD?',
      answer: 'DentoD is designed for clinics starting fresh or transitioning to a modern platform. While there is no automated migration tool, our team can help you plan a smooth transition.',
    },
    {
      question: 'Is DentoD open source like OpenDental?',
      answer: 'DentoD is a managed SaaS platform. You get all the benefits of modern software without the burden of managing code, servers, or updates.',
    },
    {
      question: 'Does DentoD work offline?',
      answer: 'DentoD requires an internet connection as it is cloud-based. However, this means you can access it from anywhere, and your data is always backed up and secure.',
    },
    {
      question: 'How does dental charting compare?',
      answer: 'DentoD uses the FDI numbering system with full 5-surface detail per tooth. While OpenDental supports both FDI and Universal numbering, DentoD provides a modern, visual charting experience optimized for web.',
    },
  ],
}
