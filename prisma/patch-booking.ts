/**
 * Fixes any clinic whose booking portal shows "No doctors available".
 * - Promotes existing admin user → role='doctor' (so booking portal finds them)
 * - Adds working hours Mon–Sat 9am–6pm if missing
 * - Adds default services if missing
 */
import { Client } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

for (const file of ['.env', '.env.local', 'prisma/.env']) {
  try {
    const content = readFileSync(resolve(process.cwd(), file), 'utf-8').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    for (const line of content.split('\n')) {
      const m = line.match(/^([^#=\s][^=]*)=(.*)$/)
      if (m) process.env[m[1].trim()] ??= m[2].trim().replace(/^["']|["']$/g, '').trim()
    }
  } catch { /* skip */ }
}

const connectionString = process.env.DATABASE_URL!
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

const DEFAULT_SERVICES = [
  { name: 'Consultation',             description: 'Initial dental consultation and examination',   duration_min: 30,  price: 1000,  color: '#6366f1' },
  { name: 'Scaling & Polishing',      description: 'Professional teeth cleaning and polishing',     duration_min: 45,  price: 3000,  color: '#0ea5e9' },
  { name: 'Tooth Extraction',         description: 'Simple tooth extraction procedure',              duration_min: 30,  price: 3500,  color: '#ef4444' },
  { name: 'Composite Filling',        description: 'Tooth-colored composite resin filling',          duration_min: 45,  price: 4500,  color: '#f59e0b' },
  { name: 'Root Canal Treatment',     description: 'Single root canal treatment',                    duration_min: 90,  price: 12000, color: '#8b5cf6' },
  { name: 'PFM Crown',                description: 'Porcelain-fused-to-metal dental crown',          duration_min: 60,  price: 18000, color: '#ec4899' },
  { name: 'Teeth Whitening',          description: 'Professional in-office teeth whitening',         duration_min: 60,  price: 10000, color: '#14b8a6' },
  { name: 'Digital X-Ray',            description: 'Full mouth digital X-ray radiograph',            duration_min: 15,  price: 1500,  color: '#84cc16' },
  { name: 'Orthodontic Consultation', description: 'Braces and alignment assessment',                duration_min: 45,  price: 2000,  color: '#f97316' },
  { name: 'Dental Implant',           description: 'Single dental implant placement',                duration_min: 120, price: 45000, color: '#06b6d4' },
]

async function patchSchema(client: Client, schema: string, clinicName: string) {
  console.log(`\n── ${clinicName} (${schema}) ──`)

  // 1. Ensure at least one doctor exists
  const doctorRes = await client.query(
    `SELECT id, name FROM "${schema}".users WHERE role = 'doctor' AND is_active = true LIMIT 1`
  )

  let doctorId: string

  if (doctorRes.rows.length > 0) {
    doctorId = doctorRes.rows[0].id
    console.log(`  Doctor already exists: ${doctorRes.rows[0].name}`)
  } else {
    // Promote the admin user to doctor role so booking portal finds them
    const adminRes = await client.query(
      `SELECT id, name FROM "${schema}".users WHERE is_active = true ORDER BY created_at LIMIT 1`
    )

    if (adminRes.rows.length > 0) {
      doctorId = adminRes.rows[0].id
      await client.query(
        `UPDATE "${schema}".users SET role = 'doctor' WHERE id = $1`,
        [doctorId]
      )
      console.log(`  Promoted "${adminRes.rows[0].name}" → role=doctor`)
    } else {
      // No users at all — create a doctor
      doctorId = randomUUID()
      await client.query(
        `INSERT INTO "${schema}".users (id, email, name, role, password_hash)
         VALUES ($1, $2, $3, 'doctor', $4)`,
        [doctorId, `doctor@${schema.replace('tenant_', '')}.pk`, `Dr. ${clinicName.split(' ')[0]}`, '$2b$12$placeholder']
      )
      console.log(`  Created new doctor user`)
    }
  }

  // 2. Add working hours Mon–Sat 9am–6pm if not already set for this doctor
  const whRes = await client.query(
    `SELECT COUNT(*) as cnt FROM "${schema}".working_hours
     WHERE (doctor_id = $1 OR doctor_id IS NULL) AND is_active = true`,
    [doctorId]
  )

  if (Number(whRes.rows[0].cnt) === 0) {
    for (let day = 1; day <= 6; day++) { // 1=Mon to 6=Sat
      await client.query(
        `INSERT INTO "${schema}".working_hours (id, doctor_id, day_of_week, start_time, end_time)
         VALUES ($1, $2, $3, '09:00', '18:00')`,
        [randomUUID(), doctorId, day]
      )
    }
    console.log(`  Working hours added (Mon–Sat 9am–6pm)`)
  } else {
    console.log(`  Working hours already set`)
  }

  // 3. Add services if none exist
  const svcRes = await client.query(
    `SELECT COUNT(*) as cnt FROM "${schema}".services WHERE is_active = true`
  )

  if (Number(svcRes.rows[0].cnt) === 0) {
    for (const svc of DEFAULT_SERVICES) {
      await client.query(
        `INSERT INTO "${schema}".services (id, name, description, duration_min, price, color)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [randomUUID(), svc.name, svc.description, svc.duration_min, svc.price, svc.color]
      )
    }
    console.log(`  ${DEFAULT_SERVICES.length} services added`)
  } else {
    console.log(`  Services already exist`)
  }

  console.log(`  ✓ Booking portal ready`)
}

async function main() {
  const client = new Client({ connectionString })
  await client.connect()

  // Get all tenants from main schema
  const tenants = await prisma.tenant.findMany({
    select: { subdomain: true, name: true, active: true }
  })

  if (tenants.length === 0) {
    console.log('No tenants found. Run demo-seed first.')
    await client.end()
    return
  }

  for (const tenant of tenants) {
    const schema = `tenant_${tenant.subdomain.replace(/-/g, '_')}`
    try {
      await patchSchema(client, schema, tenant.name)
    } catch (e) {
      console.error(`  Error patching ${schema}:`, e)
    }
  }

  await client.end()

  console.log('\n════════════════════════════════')
  console.log('All clinics patched!')
  console.log('\nBooking portals:')
  for (const t of tenants) {
    console.log(`  http://${t.subdomain}.lvh.me:3000/booking`)
  }
}

main().catch((e) => { console.error(e); process.exit(1) }).finally(() => prisma.$disconnect())
