export interface Feature {
  iconName: string
  title: string
  description: string
}

export interface FeatureCategory {
  name: string
  features: Feature[]
}

export const featureCategories: FeatureCategory[] = [
  {
    name: 'Booking & Scheduling',
    features: [
      {
        iconName: 'Calendar',
        title: 'Online Booking Portal',
        description:
          'Patients book appointments 24/7 from any device. Configurable booking flows.',
      },
      {
        iconName: 'CalendarDays',
        title: 'Appointment Calendar',
        description:
          'Day/week/month views. Color-coded status. Drag-and-drop rescheduling.',
      },
      {
        iconName: 'Users',
        title: 'Multi-Doctor Calendar',
        description:
          'Week grid with doctors as columns. See all schedules at once.',
      },
      {
        iconName: 'Bell',
        title: 'Automated Reminders',
        description:
          'Email reminders at 48h and 2h before appointments. Daily doctor digest.',
      },
    ],
  },
  {
    name: 'Patient Management',
    features: [
      {
        iconName: 'UserCircle',
        title: 'Patient Portal',
        description:
          'Patients view appointments, treatment history, and download invoices.',
      },
      {
        iconName: 'ClipboardList',
        title: 'Pre-Visit Intake Forms',
        description:
          'Digital forms for medical history, allergies, dental concerns.',
      },
      {
        iconName: 'FolderOpen',
        title: 'Patient Records',
        description:
          'Complete patient profiles with contact, medical history, and visit history.',
      },
    ],
  },
  {
    name: 'Clinical Tools',
    features: [
      {
        iconName: 'Grid3X3',
        title: 'FDI Dental Charting',
        description:
          'Full mouth diagram with 5-surface detail per tooth. Color-coded conditions.',
      },
      {
        iconName: 'ListChecks',
        title: 'Treatment Plans',
        description:
          'Multi-session treatment tracking with progress visualization.',
      },
      {
        iconName: 'Pill',
        title: 'Prescriptions',
        description:
          'Write and track prescriptions linked to appointments.',
      },
      {
        iconName: 'Image',
        title: 'X-Ray Management',
        description:
          'Upload, store, and view X-rays with tooth references.',
      },
      {
        iconName: 'FileText',
        title: 'Post-Op Instructions',
        description:
          'Template library for common procedures. Email directly to patients.',
      },
      {
        iconName: 'StickyNote',
        title: 'Clinical Notes',
        description:
          'Per-session notes by doctor, timestamped and searchable.',
      },
    ],
  },
  {
    name: 'Billing & Finance',
    features: [
      {
        iconName: 'Receipt',
        title: 'Invoicing',
        description:
          'Auto-generate from appointments. Email PDF invoices to patients.',
      },
      {
        iconName: 'CreditCard',
        title: 'Payment Recording',
        description:
          'Cash, card, bank transfer, insurance. Partial payments supported.',
      },
      {
        iconName: 'Shield',
        title: 'Insurance Management',
        description:
          'Co-pay splits, claim tracking, patient vs insurance amounts.',
      },
      {
        iconName: 'BarChart3',
        title: 'Financial Reports',
        description:
          'Monthly revenue, aging reports, export to CSV/PDF.',
      },
    ],
  },
  {
    name: 'Branding & Customization',
    features: [
      {
        iconName: 'Globe',
        title: 'Custom Subdomain',
        description:
          'yourclinic.dentod.com — your clinic\'s own URL.',
      },
      {
        iconName: 'Palette',
        title: 'Brand Colors & Logo',
        description:
          'Your colors, your logo throughout the entire experience.',
      },
      {
        iconName: 'Moon',
        title: 'Dark/Light Mode',
        description:
          'Clinic default + per-user override. Saved in cookie.',
      },
      {
        iconName: 'Lock',
        title: 'Role-Based Access',
        description:
          '6 roles with granular permissions. Staff sees only what they need.',
      },
    ],
  },
]
