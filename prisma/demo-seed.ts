import { Client } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getTenantDDL } from '../src/lib/tenant-ddl'
import { splitSQL } from '../src/lib/sql-splitter'

// Load .env / .env.local so this script works standalone via `npx tsx`
for (const file of ['.env', '.env.local', 'prisma/.env']) {
  try {
    const content = readFileSync(resolve(process.cwd(), file), 'utf-8').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    for (const line of content.split('\n')) {
      const m = line.match(/^([^#=\s][^=]*)=(.*)$/)
      if (m) process.env[m[1].trim()] ??= m[2].trim().replace(/^["']|["']$/g, '').trim()
    }
  } catch { /* file not found — skip */ }
}

const connectionString = process.env.DATABASE_URL!
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

// ─── BRIGHT SMILE DENTAL ─────────────────────────────────────────────────────

const BRIGHTSMILE = {
  name: 'Bright Smile Dental',
  subdomain: 'brightsmile',
  primaryColor: '#1f94b2',
  secondaryColor: '#505856',
  bookingFlow: 'doctor_first' as const,
  isMultiDoctor: false,
  password: 'Clinic@123',
  users: [
    { email: 'admin@brightsmile.com',    name: 'Bright Smile Dental', role: 'clinic_admin' },
    { email: 'dr.sarah@brightsmile.com', name: 'Dr. Sarah Mitchell',  role: 'doctor' },
    { email: 'dr.james@brightsmile.com', name: 'Dr. James Carter',   role: 'doctor' },
  ],
}

// ─── SERVICES ────────────────────────────────────────────────────────────────

const SERVICES = [
  { name: 'Dental Cleaning',          description: 'Professional teeth cleaning and polishing',    duration_min: 45,  price: 150,  color: '#10b981' },
  { name: 'Dental Exam',              description: 'Comprehensive oral examination',               duration_min: 30,  price: 95,   color: '#3b82f6' },
  { name: 'Tooth Filling',            description: 'Composite resin filling for cavities',         duration_min: 60,  price: 250,  color: '#f59e0b' },
  { name: 'Root Canal',               description: 'Endodontic treatment',                         duration_min: 90,  price: 850,  color: '#ef4444' },
  { name: 'Teeth Whitening',          description: 'Professional in-office whitening',             duration_min: 60,  price: 450,  color: '#8b5cf6' },
  { name: 'Crown',                    description: 'Porcelain crown placement',                    duration_min: 75,  price: 1200, color: '#06b6d4' },
  { name: 'Dental X-Ray',             description: 'Digital panoramic X-ray',                      duration_min: 15,  price: 75,   color: '#64748b' },
  { name: 'Tooth Extraction',         description: 'Simple tooth extraction',                      duration_min: 45,  price: 200,  color: '#dc2626' },
  { name: 'Dental Veneer',            description: 'Porcelain veneer per tooth',                   duration_min: 60,  price: 1500, color: '#a855f7' },
  { name: 'Orthodontic Consultation', description: 'Braces and alignment evaluation',              duration_min: 45,  price: 125,  color: '#14b8a6' },
]

// ─── PATIENTS ────────────────────────────────────────────────────────────────

const PATIENTS = [
  { full_name: 'Emily Johnson',      email: 'emily.johnson@gmail.com',  phone: '(555) 234-5678', dob: '1988-03-15', gender: 'female', address: '142 Oak Street, Springfield, IL 62701' },
  { full_name: 'Michael Williams',   email: 'michael.w@outlook.com',    phone: '(555) 345-6789', dob: '1975-11-22', gender: 'male',   address: '89 Maple Ave, Aurora, IL 60506' },
  { full_name: 'Jessica Brown',      email: 'jess.brown@yahoo.com',     phone: '(555) 456-7890', dob: '1992-07-08', gender: 'female', address: '301 Pine Rd, Naperville, IL 60540' },
  { full_name: 'David Martinez',     email: 'david.m@gmail.com',        phone: '(555) 567-8901', dob: '1983-01-30', gender: 'male',   address: '55 Cedar Lane, Evanston, IL 60201' },
  { full_name: 'Ashley Davis',       email: 'ashley.davis@icloud.com',  phone: '(555) 678-9012', dob: '1995-09-12', gender: 'female', address: '720 Birch Blvd, Peoria, IL 61602' },
  { full_name: 'Christopher Wilson', email: 'chris.wilson@gmail.com',   phone: '(555) 789-0123', dob: '1968-05-25', gender: 'male',   address: '18 Elm Court, Champaign, IL 61820' },
  { full_name: 'Sarah Thompson',     email: 'sarah.t@hotmail.com',      phone: '(555) 890-1234', dob: '1990-12-03', gender: 'female', address: '445 Walnut Dr, Rockford, IL 61101' },
  { full_name: 'James Anderson',     email: 'james.a@gmail.com',        phone: '(555) 901-2345', dob: '1979-08-17', gender: 'male',   address: '67 Spruce Way, Joliet, IL 60435' },
  { full_name: 'Amanda Garcia',      email: 'amanda.garcia@yahoo.com',  phone: '(555) 012-3456', dob: '1987-04-28', gender: 'female', address: '932 Ash St, Bloomington, IL 61701' },
  { full_name: 'Robert Taylor',      email: 'rob.taylor@outlook.com',   phone: '(555) 123-4567', dob: '1972-10-14', gender: 'male',   address: '201 Hickory Ln, Decatur, IL 62521' },
  { full_name: 'Megan Thomas',       email: 'megan.thomas@gmail.com',   phone: '(555) 234-5679', dob: '1996-02-20', gender: 'female', address: '88 Poplar Rd, Normal, IL 61761' },
  { full_name: 'Daniel Jackson',     email: 'dan.jackson@icloud.com',   phone: '(555) 345-6780', dob: '1981-06-09', gender: 'male',   address: '556 Cypress Ave, Elgin, IL 60120' },
  { full_name: 'Lauren White',       email: 'lauren.white@gmail.com',   phone: '(555) 456-7891', dob: '1993-11-27', gender: 'female', address: '123 Magnolia Dr, Waukegan, IL 60085' },
  { full_name: 'Matthew Harris',     email: 'matt.harris@yahoo.com',    phone: '(555) 567-8902', dob: '1976-03-05', gender: 'male',   address: '77 Willow Ct, Schaumburg, IL 60193' },
  { full_name: 'Brittany Clark',     email: 'brittany.c@hotmail.com',   phone: '(555) 678-9013', dob: '1989-08-31', gender: 'female', address: '400 Dogwood Ln, Arlington Heights, IL 60004' },
  { full_name: 'Andrew Lewis',       email: 'andrew.lewis@gmail.com',   phone: '(555) 789-0124', dob: '1970-12-19', gender: 'male',   address: '215 Chestnut Blvd, Des Plaines, IL 60016' },
  { full_name: 'Nicole Robinson',    email: 'nicole.r@outlook.com',     phone: '(555) 890-1235', dob: '1994-05-14', gender: 'female', address: '634 Sycamore St, Berwyn, IL 60402' },
  { full_name: 'Kevin Walker',       email: 'kevin.walker@gmail.com',   phone: '(555) 901-2346', dob: '1985-09-08', gender: 'male',   address: '91 Redwood Pl, Tinley Park, IL 60477' },
  { full_name: 'Rachel Young',       email: 'rachel.young@yahoo.com',   phone: '(555) 012-3457', dob: '1991-01-23', gender: 'female', address: '348 Sequoia Dr, Orland Park, IL 60462' },
  { full_name: 'Brandon Hall',       email: 'brandon.hall@icloud.com',  phone: '(555) 123-4568', dob: '1978-07-11', gender: 'male',   address: '502 Aspen Way, Oak Park, IL 60302' },
  { full_name: 'Stephanie Allen',    email: 'steph.allen@gmail.com',    phone: '(555) 234-5680', dob: '1997-10-06', gender: 'female', address: '176 Linden Ave, Skokie, IL 60076' },
  { full_name: 'Ryan King',          email: 'ryan.king@outlook.com',    phone: '(555) 345-6781', dob: '1982-04-18', gender: 'male',   address: '823 Hawthorn Ct, Palatine, IL 60067' },
  { full_name: 'Samantha Wright',    email: 'sam.wright@gmail.com',     phone: '(555) 456-7892', dob: '1986-11-30', gender: 'female', address: '65 Juniper Rd, Hoffman Estates, IL 60169' },
  { full_name: 'Tyler Scott',        email: 'tyler.scott@yahoo.com',    phone: '(555) 567-8903', dob: '1974-02-14', gender: 'male',   address: '440 Cottonwood Dr, Buffalo Grove, IL 60089' },
  { full_name: 'Kayla Adams',        email: 'kayla.adams@hotmail.com',  phone: '(555) 678-9014', dob: '1999-06-22', gender: 'female', address: '29 Hemlock St, Wheaton, IL 60187' },
]

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function rnd(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

// ─── SEED BRIGHT SMILE ──────────────────────────────────────────────────────

async function seedBrightSmile(client: Client) {
  const bs = BRIGHTSMILE
  const schema = `tenant_${bs.subdomain}`

  // 1. Create schema + all tables
  const ddl = getTenantDDL(schema)
  const stmts = splitSQL(ddl)
  for (const stmt of stmts) {
    await client.query(stmt)
  }
  console.log(`  Schema "${schema}" created`)

  // 2. Users (clinic_admin + 2 doctors)
  const passwordHash = await bcrypt.hash(bs.password, 12)
  const doctorIds: string[] = []
  for (const u of bs.users) {
    const id = randomUUID()
    await client.query(
      `INSERT INTO "${schema}".users (id, email, name, role, password_hash) VALUES ($1,$2,$3,$4,$5)`,
      [id, u.email, u.name, u.role, passwordHash],
    )
    if (u.role === 'doctor') doctorIds.push(id)
  }

  // 3. Services (USD pricing)
  const svcRows: { id: string; price: number; duration_min: number; name: string }[] = []
  for (const svc of SERVICES) {
    const id = randomUUID()
    await client.query(
      `INSERT INTO "${schema}".services (id,name,description,duration_min,price,color) VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, svc.name, svc.description, svc.duration_min, svc.price, svc.color],
    )
    svcRows.push({ id, price: svc.price, duration_min: svc.duration_min, name: svc.name })
  }

  // 4. Patients (US-based)
  const patientIds: string[] = []
  for (const p of PATIENTS) {
    const id = randomUUID()
    await client.query(
      `INSERT INTO "${schema}".patients (id,full_name,email,phone,date_of_birth,gender,address) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [id, p.full_name, p.email, p.phone, p.dob, p.gender, p.address],
    )
    patientIds.push(id)
  }
  console.log(`  ${PATIENTS.length} patients inserted`)

  // 5. Appointments + Invoices + Payments (May 2026 spread, 8% tax)
  const TAX_RATE = 0.08
  let invoiceSeq = 1
  let totalAppointments = 0
  let totalRevenue = 0

  // ~38 completed, ~18 confirmed, ~19 scheduled, ~2 cancelled ≈ 77 total
  const statusDistribution = (startsAt: Date): string => {
    const now = new Date(2026, 5, 1) // June 1
    if (startsAt > now) {
      return Math.random() < 0.5 ? 'scheduled' : 'confirmed'
    }
    const r = Math.random()
    if (r < 0.65) return 'completed'
    if (r < 0.90) return 'confirmed'
    return 'cancelled'
  }

  // Generate ~77 appointments across May 2026
  for (let day = 2; day <= 31; day++) {
    const apptCount = rnd(2, 4) // 2-4 per day
    for (let i = 0; i < apptCount; i++) {
      const patientId = pick(patientIds)
      const doctorId = pick(doctorIds)
      const svc = pick(svcRows)
      const hour = rnd(8, 16)
      const minute = pick([0, 15, 30, 45])
      const startsAt = new Date(2026, 4, day, hour, minute) // May 2026
      const endsAt = new Date(startsAt.getTime() + svc.duration_min * 60_000)
      const status = statusDistribution(startsAt)

      const apptId = randomUUID()
      await client.query(
        `INSERT INTO "${schema}".appointments (id,patient_id,doctor_id,service_id,starts_at,ends_at,status,created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [apptId, patientId, doctorId, svc.id, startsAt, endsAt, status, doctorId],
      )

      if (status === 'completed') {
        const invoiceId = randomUUID()
        const invoiceNumber = `INV-${String(invoiceSeq++).padStart(5, '0')}`
        const subtotal = svc.price
        const tax = Math.round(subtotal * TAX_RATE * 100) / 100
        const total = subtotal + tax
        const dueDate = new Date(startsAt)
        dueDate.setDate(dueDate.getDate() + 30)

        await client.query(
          `INSERT INTO "${schema}".invoices
             (id,patient_id,appointment_id,invoice_number,status,subtotal,discount,tax,total,issued_at,due_date)
           VALUES ($1,$2,$3,$4,'paid',$5,0,$6,$7,$8,$9)`,
          [invoiceId, patientId, apptId, invoiceNumber, subtotal, tax, total, startsAt, dueDate.toISOString().split('T')[0]],
        )

        await client.query(
          `INSERT INTO "${schema}".invoice_items (id,invoice_id,service_id,description,quantity,unit_price,total)
           VALUES ($1,$2,$3,$4,1,$5,$5)`,
          [randomUUID(), invoiceId, svc.id, svc.name, subtotal],
        )

        const paidAt = new Date(startsAt.getTime() + rnd(15, 60) * 60_000)
        await client.query(
          `INSERT INTO "${schema}".payments (id,invoice_id,amount,method,paid_at) VALUES ($1,$2,$3,$4,$5)`,
          [randomUUID(), invoiceId, total, pick(['credit_card', 'credit_card', 'cash', 'insurance']), paidAt],
        )

        totalRevenue += total
      }

      totalAppointments++
    }
  }

  console.log(`  ${totalAppointments} appointments created`)
  console.log(`  Revenue: $${totalRevenue.toLocaleString()}`)
}

// ─── MAIN ────────────────────────────────────────────────────────────────────

async function main() {
  const client = new Client({ connectionString })
  await client.connect()

  const premiumPkg = await prisma.package.findFirst({ where: { name: 'Premium' } })
  if (!premiumPkg) throw new Error('Premium package not found — run `npx prisma db seed` first.')

  console.log(`\n── ${BRIGHTSMILE.name} (${BRIGHTSMILE.subdomain}) ──`)
  const existing = await prisma.tenant.findUnique({ where: { subdomain: BRIGHTSMILE.subdomain } })
  if (existing) {
    console.log('  Already exists, skipping.')
  } else {
    await prisma.tenant.create({
      data: {
        name: BRIGHTSMILE.name,
        subdomain: BRIGHTSMILE.subdomain,
        primaryColor: BRIGHTSMILE.primaryColor,
        secondaryColor: BRIGHTSMILE.secondaryColor,
        active: true,
        packageId: premiumPkg.id,
        bookingFlow: BRIGHTSMILE.bookingFlow,
        isMultiDoctor: BRIGHTSMILE.isMultiDoctor,
      },
    })
    await seedBrightSmile(client)
    console.log(`  ✓ Done`)
  }

  await client.end()

  console.log('\n════════════════════════════════')
  console.log('Demo seed complete!')
  console.log(`\nClinic: http://${BRIGHTSMILE.subdomain}.lvh.me:3000`)
  for (const u of BRIGHTSMILE.users) {
    console.log(`  ${u.role.padEnd(12)} ${u.email} / ${BRIGHTSMILE.password}`)
  }
  console.log('\nSuper Admin: http://app.lvh.me:3000')
  console.log(`  Login: admin@dentod.com / Abc1214@`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
