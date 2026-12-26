export interface SolutionBenefit {
  title: string
  description: string
}

export interface SolutionFaq {
  question: string
  answer: string
}

export interface Solution {
  slug: string
  /** Short label used in nav, cards, and breadcrumbs */
  name: string
  /** Lucide icon name, resolved at render time */
  iconName: string
  /** H1 on the detail page */
  heading: string
  /** SEO <title> (without the " | DentoD" template suffix) */
  metaTitle: string
  metaDescription: string
  /** One-line summary under the H1 and in cards */
  tagline: string
  /** Intro paragraph */
  intro: string
  benefits: SolutionBenefit[]
  /** Concrete capabilities, rendered as a checklist */
  capabilities: string[]
  faqs: SolutionFaq[]
}

export const solutions: Solution[] = [
  {
    slug: 'online-booking',
    name: 'Online Booking',
    iconName: 'CalendarCheck',
    heading: 'Online Booking Software for Dental Clinics',
    metaTitle: 'Online Dental Booking Software — Let Patients Book 24/7',
    metaDescription:
      'Let patients book dental appointments online, day or night. DentoD online booking shows real availability, confirms instantly, and reduces no-shows.',
    tagline: 'Let patients book themselves, 24/7 — no phone tag, no missed calls.',
    intro:
      'Every missed call is a missed appointment. DentoD online booking gives patients a branded, self-service way to see your real availability and confirm a slot in seconds — at midnight, on a weekend, whenever it suits them. Because patients choose their own time, they show up more often.',
    benefits: [
      {
        title: 'Capture After-Hours Demand',
        description:
          'More than half of booking intent happens outside office hours. A 24/7 booking page captures patients the moment they decide, instead of losing them to voicemail.',
      },
      {
        title: 'Fewer No-Shows',
        description:
          'Self-scheduled appointments have lower no-show rates. Patients are more committed to a time they chose themselves — and automated reminders keep it top of mind.',
      },
      {
        title: 'Free Up Your Front Desk',
        description:
          'Every appointment booked online is one your team did not have to schedule by phone, freeing them to focus on the patients in the office.',
      },
      {
        title: 'Always Accurate Availability',
        description:
          'Booking is tied to your live schedule and working hours, so patients only ever see slots you can actually honor. No double-bookings.',
      },
    ],
    capabilities: [
      'Real-time availability based on your working hours and existing appointments',
      'Branded booking page on your own subdomain',
      'Instant confirmation emails the moment a patient books',
      'Automated appointment reminders to cut no-shows',
      'Patient self-service rescheduling and cancellation',
    ],
    faqs: [
      {
        question: 'Can patients book without creating an account?',
        answer:
          'Yes. DentoD makes the booking flow as frictionless as possible so patients can request and confirm an appointment quickly, then access a branded portal for ongoing management.',
      },
      {
        question: 'Will online booking conflict with appointments booked by my staff?',
        answer:
          'No. Online booking reads from the same live schedule your front desk uses, so availability is always in sync and double-bookings are prevented.',
      },
      {
        question: 'Does the booking page carry my clinic’s branding?',
        answer:
          'Yes. Your booking experience runs on your own branded subdomain with your logo and colors. Patients book with your clinic, not a generic vendor.',
      },
    ],
  },
  {
    slug: 'patient-portal',
    name: 'Patient Portal',
    iconName: 'UserRound',
    heading: 'Branded Patient Portal for Your Dental Practice',
    metaTitle: 'Branded Dental Patient Portal Software',
    metaDescription:
      'Give patients a secure, fully branded portal to book appointments, manage their care, and stay in touch — all under your clinic’s name, not ours.',
    tagline: 'Your brand, your portal — patients experience your clinic, not our software.',
    intro:
      'A patient portal is the front door to your practice online. DentoD gives every clinic a fully white-labeled portal on its own subdomain — your logo, your colors, your name. Patients book, manage appointments, and communicate with you through an experience that builds trust in your brand at every step.',
    benefits: [
      {
        title: 'Fully White-Labeled',
        description:
          'Unlike systems that bolt a generic portal onto your practice, DentoD puts your brand front and center. Patients never see “DentoD” — they see you.',
      },
      {
        title: 'Reduce Front-Desk Load',
        description:
          'Self-service booking, rescheduling, and account management absorb routine phone volume so your team can focus on care.',
      },
      {
        title: 'Stronger Patient Relationships',
        description:
          'A modern, convenient experience meets patients where they are and keeps them coming back. Recognizable, branded communication builds loyalty.',
      },
      {
        title: 'One Secure Home for Everything',
        description:
          'Patients always know where to go, and their information is secure, isolated per practice, and backed up automatically in the cloud.',
      },
    ],
    capabilities: [
      'Fully branded portal on your own subdomain',
      'Self-service appointment booking and rescheduling',
      'Secure patient sign-in with password reset flows',
      'Branded confirmations and reminders',
      'Per-practice data isolation for privacy and security',
    ],
    faqs: [
      {
        question: 'Is the portal really white-labeled?',
        answer:
          'Yes. The portal runs on your own subdomain with your branding throughout. Your patients interact with your clinic’s identity, not a third-party vendor’s.',
      },
      {
        question: 'How is patient data kept private?',
        answer:
          'Each practice’s data is strictly isolated so no clinic can ever see another’s records, and everything is encrypted and backed up automatically.',
      },
      {
        question: 'Do patients need to install anything?',
        answer:
          'No. The portal works in any modern web browser on desktop or mobile — there is nothing to download.',
      },
    ],
  },
  {
    slug: 'dental-charting',
    name: 'Dental Charting',
    iconName: 'Activity',
    heading: 'Digital Dental Charting Software',
    metaTitle: 'Digital Dental Charting Software — FDI Tooth Charting',
    metaDescription:
      'Fast, accurate digital dental charting with FDI notation. Record conditions and treatment chairside, then flow it straight into plans and billing.',
    tagline: 'Chart chairside in real time — then turn it into a plan and an invoice automatically.',
    intro:
      'DentoD replaces the paper odontogram with a fast, clickable digital chart. Clinicians record existing conditions, planned treatment, and completed work directly on the tooth chart — and because charting connects to treatment planning and billing, there is no double entry and no transcription errors.',
    benefits: [
      {
        title: 'Built for Speed',
        description:
          'A clean, clickable interface lets clinicians chart in real time during the appointment instead of writing on paper and re-entering later.',
      },
      {
        title: 'FDI Notation',
        description:
          'Charting uses the FDI (ISO) two-digit system so the chart matches how your clinicians already think about each tooth.',
      },
      {
        title: 'Connected End to End',
        description:
          'A planned procedure on the chart flows into the treatment plan the patient reviews, then into billing once it is completed.',
      },
      {
        title: 'Paperless and Accessible',
        description:
          'Charts live in the cloud alongside notes and images — backed up automatically and viewable from any operatory or device.',
      },
    ],
    capabilities: [
      'Interactive, clickable tooth chart with FDI notation',
      'Record existing, planned, and completed work with clear status',
      'Charting that flows directly into treatment plans',
      'Connected to billing so completed work becomes an invoice',
      'Cloud-based access from any device, backed up automatically',
    ],
    faqs: [
      {
        question: 'Which notation system does DentoD use?',
        answer:
          'DentoD supports FDI (ISO) two-digit charting, identifying each tooth by quadrant and position.',
      },
      {
        question: 'Does charting connect to billing?',
        answer:
          'Yes. Completed treatment recorded on the chart flows into billing automatically, eliminating duplicate data entry and reducing missed charges.',
      },
      {
        question: 'Can I access charts from multiple operatories?',
        answer:
          'Yes. Because DentoD is cloud-based, charts are available in real time from any device in any operatory.',
      },
    ],
  },
  {
    slug: 'billing-and-invoicing',
    name: 'Billing & Invoicing',
    iconName: 'Receipt',
    heading: 'Dental Billing and Invoicing Software',
    metaTitle: 'Dental Billing & Invoicing Software',
    metaDescription:
      'Generate clean, itemized invoices straight from completed treatment, track outstanding balances, and get paid faster with DentoD billing tools.',
    tagline: 'Turn completed treatment into clean, itemized invoices — and get paid faster.',
    intro:
      'Billing is where practices quietly lose money to errors and delays. DentoD connects clinical work to your finances so completed treatment becomes an accurate, branded invoice with no re-entry. Track balances at a glance and give patients an easy way to pay.',
    benefits: [
      {
        title: 'No Double Entry',
        description:
          'Completed treatment flows from the chart into billing automatically, eliminating a whole category of missed and mismatched charges.',
      },
      {
        title: 'Professional, Branded Invoices',
        description:
          'Every invoice is itemized, consistent, and carries your clinic’s branding — so patients understand exactly what they owe.',
      },
      {
        title: 'Clear View of Balances',
        description:
          'See who owes what and how overdue it is in real time, turning a vague worry into an actionable list your team can work through.',
      },
      {
        title: 'Easier Payment, Faster Cash Flow',
        description:
          'Make it simple for patients to settle balances and shorten the time between treatment and payment.',
      },
    ],
    capabilities: [
      'Invoices generated automatically from completed treatment',
      'Itemized, branded invoice layouts',
      'Real-time view of outstanding balances',
      'Treatment-plan estimates so patients know costs up front',
      'Reporting to spot revenue and collection trends',
    ],
    faqs: [
      {
        question: 'Can I see all outstanding balances in one place?',
        answer:
          'Yes. DentoD gives you a real-time view of outstanding balances so your team can follow up consistently and keep cash flow healthy.',
      },
      {
        question: 'Do invoices include my clinic’s branding?',
        answer:
          'Yes. Invoices are itemized and carry your branding, reinforcing your professional image and reducing patient confusion.',
      },
      {
        question: 'Does billing connect to clinical work?',
        answer:
          'Yes. Completed treatment recorded during charting flows into billing automatically, so charges are accurate and nothing is missed.',
      },
    ],
  },
  {
    slug: 'appointment-scheduling',
    name: 'Appointment Scheduling',
    iconName: 'CalendarClock',
    heading: 'Dental Appointment Scheduling Software',
    metaTitle: 'Dental Appointment Scheduling Software',
    metaDescription:
      'A clear, flexible scheduling system built for dental clinics — manage providers, working hours, and appointments from any device, with automated reminders.',
    tagline: 'A schedule your whole team can see and manage from anywhere.',
    intro:
      'Your schedule is the heartbeat of the practice. DentoD gives you a clear, flexible calendar that reflects your providers and working hours, syncs with online booking, and is accessible from any device — so the front desk, associates, and managers all work from the same source of truth.',
    benefits: [
      {
        title: 'One Source of Truth',
        description:
          'Online booking and staff scheduling read from the same live calendar, so availability is always accurate and double-bookings are prevented.',
      },
      {
        title: 'Configurable Working Hours',
        description:
          'Set the hours and availability that match how your practice actually runs, and let the system enforce them automatically.',
      },
      {
        title: 'Access From Anywhere',
        description:
          'Check tomorrow’s schedule from home or between locations — no VPN, no workstation tied to a back-room server.',
      },
      {
        title: 'Fewer Gaps and No-Shows',
        description:
          'Automated reminders and easy rescheduling help keep your chairs full and your day running on time.',
      },
    ],
    capabilities: [
      'Live calendar reflecting providers and working hours',
      'Configurable working-hours and availability rules',
      'In sync with online booking — no double-bookings',
      'Automated appointment reminders',
      'Accessible from any device, anywhere',
    ],
    faqs: [
      {
        question: 'Can I set different working hours for the practice?',
        answer:
          'Yes. You can configure working hours and availability so the schedule and online booking reflect exactly how your clinic operates.',
      },
      {
        question: 'Is the schedule available remotely?',
        answer:
          'Yes. Because DentoD is cloud-based, your team can view and manage the schedule from any device, anywhere, without a VPN.',
      },
      {
        question: 'Does scheduling integrate with online booking?',
        answer:
          'Yes. Staff scheduling and patient online booking share the same live calendar, keeping availability accurate at all times.',
      },
    ],
  },
  {
    slug: 'cloud-based-software',
    name: 'Cloud Software',
    iconName: 'Cloud',
    heading: 'Cloud-Based Dental Practice Management Software',
    metaTitle: 'Cloud-Based Dental Practice Management Software',
    metaDescription:
      'Run your entire dental practice in the cloud — no servers, no IT, automatic backups, and access from anywhere. The modern alternative to desktop software.',
    tagline: 'No servers. No IT. Just open a browser and run your whole practice.',
    intro:
      'DentoD is built cloud-first, not bolted onto an aging desktop system. There is nothing to install and nothing to maintain. Updates and security patches happen automatically, your data is backed up continuously, and every feature is available from any device, anywhere.',
    benefits: [
      {
        title: 'Zero IT Overhead',
        description:
          'No server to buy, configure, or maintain. When a desktop system’s server fails, the practice stops — with the cloud, there is nothing to fail in your office.',
      },
      {
        title: 'Automatic Backups',
        description:
          'Your data is backed up continuously to secure, redundant infrastructure. A lost or stolen device never means lost records.',
      },
      {
        title: 'Always Up to Date',
        description:
          'Every clinic runs the latest version automatically. New features and fixes arrive without a costly manual upgrade.',
      },
      {
        title: 'Work From Anywhere',
        description:
          'Schedules, records, charts, and billing are available from home, between locations, or chairside — no VPN required.',
      },
    ],
    capabilities: [
      'Nothing to install — runs in any modern browser',
      'Automatic updates and security patching',
      'Continuous, redundant backups',
      'Encryption in transit and at rest',
      'Accessible from any device, anywhere',
    ],
    faqs: [
      {
        question: 'Do I need to install or maintain anything?',
        answer:
          'No. DentoD runs entirely in the browser. There are no servers to manage and no software to update — we handle all of it for you.',
      },
      {
        question: 'Is cloud software secure?',
        answer:
          'Yes. Reputable cloud platforms invest more in security than any single clinic could on its own, including encryption, monitoring, automatic patching, and redundant backups.',
      },
      {
        question: 'What happens if a computer is lost or breaks?',
        answer:
          'Your data is safe. Because everything lives in the cloud, you simply log in from another device and pick up where you left off.',
      },
    ],
  },
  {
    slug: 'custom-branding',
    name: 'Custom Branding',
    iconName: 'Palette',
    heading: 'White-Label Branding for Your Dental Practice',
    metaTitle: 'White-Label Dental Software — Your Brand Everywhere',
    metaDescription:
      'Put your clinic’s brand front and center. DentoD offers a fully white-labeled portal, booking page, and communications on your own subdomain.',
    tagline: 'Your logo, your colors, your subdomain — patients never see our name.',
    intro:
      'Most dental software makes patients interact with the vendor’s brand. DentoD does the opposite. Your booking page, patient portal, reminders, and invoices all carry your clinic’s identity on your own subdomain. Every patient touchpoint builds equity in your practice, not someone else’s software.',
    benefits: [
      {
        title: 'A Consistent Brand Experience',
        description:
          'From the booking page to the invoice, patients see one cohesive brand — yours — which reinforces professionalism and trust.',
      },
      {
        title: 'Higher Trust and Engagement',
        description:
          'Patients recognize and act on communication that clearly comes from their own dentist, improving open rates and reducing no-shows.',
      },
      {
        title: 'Your Own Subdomain',
        description:
          'Run your portal on a branded subdomain so the entire experience feels like a natural extension of your clinic’s website.',
      },
      {
        title: 'Build Equity in Your Practice',
        description:
          'Every branded touchpoint compounds over time, strengthening your practice’s identity instead of promoting a software vendor.',
      },
    ],
    capabilities: [
      'Your logo and colors throughout the experience',
      'Branded portal and booking page on your own subdomain',
      'Branded appointment confirmations and reminders',
      'Branded, itemized invoices',
      'A patient experience that never exposes the DentoD name',
    ],
    faqs: [
      {
        question: 'Will patients ever see the DentoD brand?',
        answer:
          'No. The patient-facing experience is fully white-labeled with your branding on your own subdomain. Patients experience your clinic, not our software.',
      },
      {
        question: 'Can I use my own logo and colors?',
        answer:
          'Yes. You configure your logo and colors so the portal, booking page, and communications match your clinic’s identity.',
      },
      {
        question: 'How long does branding take to set up?',
        answer:
          'Just minutes. Sign up, add your logo and colors, and your branded portal is ready to share with patients the same day.',
      },
    ],
  },
  {
    slug: 'reporting-analytics',
    name: 'Reporting & Analytics',
    iconName: 'BarChart3',
    heading: 'Dental Practice Reporting and Analytics',
    metaTitle: 'Dental Practice Reporting & Analytics Software',
    metaDescription:
      'Understand your practice at a glance. DentoD reporting surfaces revenue, appointments, and collections trends so you can make confident decisions.',
    tagline: 'Turn your practice data into decisions you can act on.',
    intro:
      'You cannot improve what you cannot see. DentoD turns the activity flowing through your practice — appointments, treatment, and billing — into clear reports that reveal what is working and where to focus, so you lead with data instead of guesswork.',
    benefits: [
      {
        title: 'See Revenue Clearly',
        description:
          'Understand which services drive the most revenue and how collections are trending, so you can focus your practice where it matters.',
      },
      {
        title: 'Spot Problems Early',
        description:
          'Identify rising no-show rates, slipping collections, or scheduling gaps before they become serious — while they are still easy to fix.',
      },
      {
        title: 'Built on Live Data',
        description:
          'Reports reflect the real activity in your practice, not a stale export, so the numbers you act on are always current.',
      },
      {
        title: 'Decisions Without the Spreadsheets',
        description:
          'Insights are a click away inside DentoD — no manual exports, no stitching together reports from multiple tools.',
      },
    ],
    capabilities: [
      'Revenue and collections overview',
      'Appointment and scheduling insights',
      'No-show and cancellation trends',
      'Live data drawn from your real practice activity',
      'Export-ready reporting for deeper analysis',
    ],
    faqs: [
      {
        question: 'What kind of reports does DentoD provide?',
        answer:
          'DentoD surfaces the metrics that matter to a dental practice — revenue, appointments, collections, and no-show trends — drawn directly from your live activity.',
      },
      {
        question: 'Is the data real-time?',
        answer:
          'Yes. Reports are built on your live practice data, so what you see reflects what is actually happening right now.',
      },
      {
        question: 'Can I export the data?',
        answer:
          'Yes. DentoD supports export-ready reporting so you can take your numbers into other tools for deeper analysis when needed.',
      },
    ],
  },
  {
    slug: 'multi-location',
    name: 'Multi-Location',
    iconName: 'Building2',
    heading: 'Software for Multi-Location Dental Groups',
    metaTitle: 'Multi-Location Dental Practice Software',
    metaDescription:
      'Run multiple dental locations from one cloud platform. DentoD gives groups and DSOs access from anywhere, consistent branding, and centralized management.',
    tagline: 'One cloud platform to run every location — accessible from anywhere.',
    intro:
      'Growing groups and DSOs need software that scales with them. Because DentoD is cloud-native, there are no per-location servers to maintain and no VPNs to wrestle with. Owners and managers can move between locations — or work remotely — with full access to schedules, records, and reporting from any device.',
    benefits: [
      {
        title: 'Access Every Location From Anywhere',
        description:
          'Cloud-first architecture means owners and traveling associates work from any device, at any location, without remote-desktop workarounds.',
      },
      {
        title: 'No Per-Location IT',
        description:
          'Skip the back-room server at every site. There is nothing to install or maintain, which keeps expansion fast and costs predictable.',
      },
      {
        title: 'Consistent Branding',
        description:
          'Deliver the same polished, branded patient experience across every location your group operates.',
      },
      {
        title: 'Predictable Costs as You Grow',
        description:
          'Transparent, all-inclusive pricing makes it easy to budget as you add locations — no surprise add-on fees.',
      },
    ],
    capabilities: [
      'Cloud access to every location from any device',
      'No per-site servers or VPN setup',
      'Consistent branded experience across locations',
      'Centralized, anywhere-access management',
      'Predictable, all-inclusive pricing as you scale',
    ],
    faqs: [
      {
        question: 'Can I manage multiple locations from one account?',
        answer:
          'DentoD is cloud-native, so owners and managers can access their practice from any device, anywhere — ideal for groups operating across multiple sites.',
      },
      {
        question: 'Do I need separate servers for each location?',
        answer:
          'No. There is nothing to install at any location. Everything runs in the cloud, which keeps expansion fast and IT costs near zero.',
      },
      {
        question: 'How does pricing work for multiple locations?',
        answer:
          'DentoD uses transparent, all-inclusive pricing with no hidden add-on fees, making it easy to budget as your group grows. See our pricing page for details.',
      },
    ],
  },
]

export function getSolution(slug: string): Solution | undefined {
  return solutions.find((s) => s.slug === slug)
}
