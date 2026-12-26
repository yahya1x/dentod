import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma'
import bcrypt from 'bcryptjs'

const connectionString = process.env.DATABASE_URL!
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

const modules = [
  { key: 'booking_portal',    name: 'Booking Portal',       description: 'Online appointment booking for patients',       icon: 'calendar',        category: 'core',     sortOrder: 0  },
  { key: 'reminders',         name: 'Reminders',            description: 'Automated appointment reminders via SMS/email',  icon: 'bell',            category: 'core',     sortOrder: 1  },
  { key: 'patient_portal',    name: 'Patient Portal',       description: 'Self-service portal for patients',               icon: 'user',            category: 'core',     sortOrder: 2  },
  { key: 'multi_doctor',      name: 'Multi-Doctor',         description: 'Support for multiple doctors per clinic',        icon: 'users',           category: 'core',     sortOrder: 3  },
  { key: 'dental_charting',   name: 'Dental Charting',      description: 'Interactive dental chart for tooth conditions',  icon: 'scan',            category: 'clinical', sortOrder: 4  },
  { key: 'clinical_notes',    name: 'Clinical Notes',       description: 'SOAP-format clinical notes per appointment',     icon: 'file-text',       category: 'clinical', sortOrder: 5  },
  { key: 'treatment_plans',   name: 'Treatment Plans',      description: 'Multi-session treatment planning',               icon: 'clipboard-list',  category: 'clinical', sortOrder: 6  },
  { key: 'prescriptions',     name: 'Prescriptions',        description: 'Digital prescription management',                icon: 'pill',            category: 'clinical', sortOrder: 7  },
  { key: 'xray_uploads',      name: 'X-Ray Uploads',        description: 'Upload and manage X-ray images',                 icon: 'image',           category: 'clinical', sortOrder: 8  },
  { key: 'post_op',           name: 'Post-Op Instructions', description: 'Post-operative care instructions for patients',  icon: 'heart-pulse',     category: 'clinical', sortOrder: 9  },
  { key: 'billing',           name: 'Billing',              description: 'Invoicing and payment tracking',                 icon: 'credit-card',     category: 'billing',  sortOrder: 10 },
  { key: 'insurance',         name: 'Insurance',            description: 'Insurance claims and coverage management',       icon: 'shield',          category: 'billing',  sortOrder: 11 },
  { key: 'financial_reports', name: 'Financial Reports',    description: 'Revenue reports and financial analytics',        icon: 'bar-chart-3',     category: 'billing',  sortOrder: 12 },
]

const packages = [
  {
    name: 'Starter',
    description: 'Essential tools for small single-doctor clinics',
    price: 29,
    billingPeriod: 'monthly',
    isPopular: false,
    sortOrder: 0,
    modules: ['booking_portal', 'reminders'],
    bullets: [
      { text: 'Online Booking Portal', included: true, sortOrder: 0 },
      { text: 'Automated Email Reminders', included: true, sortOrder: 1 },
      { text: 'Up to 2 Staff Accounts', included: true, sortOrder: 2 },
      { text: 'Your Brand & Subdomain', included: true, sortOrder: 3 },
      { text: 'Patient Portal', included: false, sortOrder: 4 },
      { text: 'Dental Charting', included: false, sortOrder: 5 },
      { text: 'Billing & Invoicing', included: false, sortOrder: 6 },
    ],
  },
  {
    name: 'Professional',
    description: 'Full-featured suite for growing clinics',
    price: 79,
    billingPeriod: 'monthly',
    isPopular: true,
    sortOrder: 1,
    modules: [
      'booking_portal', 'reminders', 'patient_portal', 'multi_doctor',
      'dental_charting', 'clinical_notes', 'treatment_plans', 'prescriptions',
      'xray_uploads', 'post_op', 'billing',
    ],
    bullets: [
      { text: 'Everything in Starter', included: true, sortOrder: 0 },
      { text: 'Patient Portal & Intake Forms', included: true, sortOrder: 1 },
      { text: 'Multi-Doctor Calendar', included: true, sortOrder: 2 },
      { text: 'FDI Dental Charting', included: true, sortOrder: 3 },
      { text: 'Treatment Plans & Prescriptions', included: true, sortOrder: 4 },
      { text: 'X-Ray Management', included: true, sortOrder: 5 },
      { text: 'Billing & Invoicing', included: true, sortOrder: 6 },
      { text: 'Post-Op Instructions', included: true, sortOrder: 7 },
      { text: 'Unlimited Staff Accounts', included: true, sortOrder: 8 },
      { text: 'Insurance Management', included: false, sortOrder: 9 },
      { text: 'Financial Reports', included: false, sortOrder: 10 },
    ],
  },
  {
    name: 'Premium',
    description: 'Complete platform with all features including insurance and analytics',
    price: 149,
    billingPeriod: 'monthly',
    isPopular: false,
    sortOrder: 2,
    modules: modules.map((m) => m.key),
    bullets: [
      { text: 'Everything in Professional', included: true, sortOrder: 0 },
      { text: 'Insurance Split & Claims', included: true, sortOrder: 1 },
      { text: 'Financial Reports & Export', included: true, sortOrder: 2 },
      { text: 'Revenue Analytics', included: true, sortOrder: 3 },
      { text: 'Priority Support', included: true, sortOrder: 4 },
    ],
  },
]

async function main() {
  console.log('Seeding modules...')
  for (const mod of modules) {
    await prisma.module.upsert({
      where: { key: mod.key },
      update: {
        name: mod.name,
        description: mod.description,
        icon: mod.icon,
        category: mod.category,
        sortOrder: mod.sortOrder,
      },
      create: mod,
    })
  }
  console.log(`  ${modules.length} modules seeded`)

  console.log('Seeding packages...')
  for (const pkg of packages) {
    const { modules: moduleKeys, bullets, ...pkgData } = pkg
    const created = await prisma.package.upsert({
      where: { name: pkgData.name },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      update: pkgData as any,
      create: pkgData,
    })

    // Delete existing package_modules then recreate (idempotent)
    await prisma.packageModule.deleteMany({ where: { packageId: created.id } })
    await prisma.packageModule.createMany({
      data: moduleKeys.map((key) => ({ packageId: created.id, moduleKey: key })),
    })

    // Delete existing bullets then recreate (idempotent)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any
    await db.packageBullet.deleteMany({ where: { packageId: created.id } })
    await db.packageBullet.createMany({
      data: bullets.map((b: Record<string, unknown>) => ({ packageId: created.id, ...b })),
    })

    console.log(`  ${created.name}: ${moduleKeys.length} modules, ${bullets.length} bullets`)
  }

  // Seed default super admin if not exists
  const adminEmail = 'admin@dentod.com'
  const existing = await prisma.superAdmin.findUnique({ where: { email: adminEmail } })
  if (!existing) {
    const passwordHash = await bcrypt.hash('Abc1214@', 12)
    await prisma.superAdmin.create({
      data: {
        email: adminEmail,
        name: 'Super Admin',
        passwordHash,
      },
    })
    console.log(`Super admin created: ${adminEmail}`)
  } else {
    console.log(`Super admin already exists: ${adminEmail}`)
  }

  console.log('Seed complete.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
