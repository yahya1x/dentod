import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma'

const connectionString = process.env.DATABASE_URL!
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

const categories = [
  {
    title: 'Getting Started',
    slug: 'getting-started',
    description: 'Set up your clinic and learn the basics in minutes.',
    icon: 'Rocket',
    color: 'teal',
    order: 0,
    articles: [
      {
        title: 'Welcome to DentoD',
        slug: 'welcome-to-dentod',
        description: 'A quick tour of what DentoD does for your clinic.',
        tags: ['intro', 'overview'],
        order: 0,
        isPublished: true,
        content: `<h2>Welcome to DentoD</h2><p>DentoD is a cloud-based dental practice management platform built around <strong>your brand</strong>.</p><h2>What you can do</h2><ul><li>Take online bookings from patients 24/7</li><li>Manage appointments, patients, and treatment plans</li><li>Send automated reminders</li><li>Handle billing and invoicing</li></ul><blockquote>Tip: You can be live in about 5 minutes — no installs required.</blockquote><p>Head to the <strong>Dashboard</strong> to get started.</p>`,
      },
      {
        title: 'Setting up your clinic profile',
        slug: 'setting-up-your-clinic-profile',
        description: 'Add your logo, colors, and working hours.',
        tags: ['setup', 'branding'],
        order: 1,
        isPublished: true,
        content: `<h2>Setting up your clinic profile</h2><p>Your branded portal is configured from <strong>Settings</strong>.</p><ol><li>Upload your clinic <strong>logo</strong>.</li><li>Pick your <strong>primary</strong> and <strong>secondary</strong> colors.</li><li>Set your <strong>working hours</strong> so patients only book available slots.</li></ol><p>Once saved, your patient-facing booking page updates instantly.</p>`,
      },
    ],
  },
  {
    title: 'Appointments',
    slug: 'appointments',
    description: 'Booking, rescheduling, and managing your calendar.',
    icon: 'Calendar',
    color: 'indigo',
    order: 1,
    articles: [
      {
        title: 'How online booking works',
        slug: 'how-online-booking-works',
        description: 'Understand the patient booking flow end to end.',
        tags: ['booking', 'calendar'],
        order: 0,
        isPublished: true,
        content: `<h2>How online booking works</h2><p>Patients visit your branded booking page and:</p><ol><li>Choose a <strong>service</strong> (and a <strong>doctor</strong>, if your clinic has multiple).</li><li>Pick an available <strong>time slot</strong>.</li><li>Confirm with their contact details.</li></ol><p>The appointment appears on your calendar immediately, and the patient receives a confirmation.</p>`,
      },
      {
        title: 'Rescheduling and cancellations',
        slug: 'rescheduling-and-cancellations',
        description: 'Move or cancel an appointment without losing the slot.',
        tags: ['reschedule', 'cancel'],
        order: 1,
        isPublished: true,
        content: `<h2>Rescheduling and cancellations</h2><p>Open the appointment from your calendar and choose <strong>Reschedule</strong> or <strong>Cancel</strong>.</p><ul><li>Rescheduling frees the original slot for other patients.</li><li>Cancelled slots return to availability automatically.</li></ul><p>Patients are notified by email whenever an appointment changes.</p>`,
      },
    ],
  },
  {
    title: 'Billing & Invoices',
    slug: 'billing-and-invoices',
    description: 'Create invoices and track payments.',
    icon: 'CreditCard',
    color: 'amber',
    order: 2,
    articles: [
      {
        title: 'Creating your first invoice',
        slug: 'creating-your-first-invoice',
        description: 'Bill a patient for completed treatments.',
        tags: ['billing', 'invoice'],
        order: 0,
        isPublished: true,
        content: `<h2>Creating your first invoice</h2><p>Go to <strong>Billing → New Invoice</strong>.</p><ol><li>Select the <strong>patient</strong>.</li><li>Add <strong>line items</strong> for each treatment or service.</li><li>Apply any <strong>discounts</strong> or taxes.</li><li>Save and send.</li></ol><p>You can track whether each invoice is <strong>paid</strong>, <strong>pending</strong>, or <strong>overdue</strong> from the billing dashboard.</p>`,
      },
    ],
  },
]

async function main() {
  for (const cat of categories) {
    const { articles, ...categoryData } = cat
    const category = await prisma.helpCategory.upsert({
      where: { slug: categoryData.slug },
      update: categoryData,
      create: categoryData,
    })

    for (const article of articles) {
      await prisma.helpArticle.upsert({
        where: { slug: article.slug },
        update: { ...article, categoryId: category.id },
        create: { ...article, categoryId: category.id },
      })
    }
    console.log(`Seeded category "${category.title}" with ${articles.length} articles`)
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
