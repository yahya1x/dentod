import { Client } from 'pg'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Load env
for (const file of ['.env', '.env.local', 'prisma/.env']) {
  try {
    const content = readFileSync(resolve(process.cwd(), file), 'utf-8').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    for (const line of content.split('\n')) {
      const m = line.match(/^([^#=\s][^=]*)=(.*)$/)
      if (m) process.env[m[1].trim()] ??= m[2].trim().replace(/^["']|["']$/g, '').trim()
    }
  } catch { /* skip */ }
}

const TODAY = new Date('2026-06-01')

function todayAt(hour: number, minute = 0): Date {
  const d = new Date(TODAY)
  d.setHours(hour, minute, 0, 0)
  return d
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

// Today's appointment slots per clinic
const CLINICS = [
  { schema: 'tenant_smilecare', prefix: 'SMIL' },
  { schema: 'tenant_dentalplus', prefix: 'DENT' },
  { schema: 'tenant_citydental', prefix: 'CITY' },
]

// Morning completed appointments (already done today)
const MORNING_SLOTS = [
  { hour: 9,  minute: 0  },
  { hour: 9,  minute: 30 },
  { hour: 10, minute: 0  },
  { hour: 10, minute: 30 },
  { hour: 11, minute: 0  },
]

// Afternoon scheduled appointments (upcoming today)
const AFTERNOON_SLOTS = [
  { hour: 13, minute: 0  },
  { hour: 13, minute: 30 },
  { hour: 14, minute: 0  },
  { hour: 14, minute: 30 },
  { hour: 15, minute: 0  },
  { hour: 15, minute: 30 },
  { hour: 16, minute: 0  },
]

async function patchClinic(client: Client, schema: string, prefix: string) {
  // Get existing patients, doctor, services
  const patientsRes = await client.query(`SELECT id FROM "${schema}".patients LIMIT 20`)
  const doctorRes   = await client.query(`SELECT id FROM "${schema}".users WHERE role = 'doctor' LIMIT 1`)
  const servicesRes = await client.query(`SELECT id, name, price, duration_min FROM "${schema}".services`)

  const patientIds = patientsRes.rows.map((r: { id: string }) => r.id)
  const doctorId   = doctorRes.rows[0]?.id
  const services   = servicesRes.rows as { id: string; name: string; price: string; duration_min: number }[]

  if (!doctorId || patientIds.length === 0) {
    console.log(`  Skipping ${schema} — no doctor/patients found`)
    return
  }

  // Get current max invoice number suffix
  const invRes = await client.query(
    `SELECT invoice_number FROM "${schema}".invoices ORDER BY created_at DESC LIMIT 1`
  )
  let invSeq = 200 // start today's invoices from 200 to avoid collisions

  let todayRevenue = 0

  // ── Morning: completed appointments with invoices + payments ──────────────
  for (const slot of MORNING_SLOTS) {
    const svc       = pick(services)
    const patientId = pick(patientIds)
    const startsAt  = todayAt(slot.hour, slot.minute)
    const endsAt    = new Date(startsAt.getTime() + svc.duration_min * 60_000)
    const apptId    = randomUUID()

    await client.query(
      `INSERT INTO "${schema}".appointments
         (id,patient_id,doctor_id,service_id,starts_at,ends_at,status,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,'completed',$7)`,
      [apptId, patientId, doctorId, svc.id, startsAt, endsAt, doctorId],
    )

    const invoiceId     = randomUUID()
    const invoiceNumber = `INV-${prefix}-TODAY-${String(invSeq++).padStart(3, '0')}`
    const subtotal      = Number(svc.price)
    const discount      = Math.random() < 0.15 ? Math.round(subtotal * 0.1) : 0
    const total         = subtotal - discount
    const dueDate       = new Date(TODAY)
    dueDate.setDate(dueDate.getDate() + 7)

    await client.query(
      `INSERT INTO "${schema}".invoices
         (id,patient_id,appointment_id,invoice_number,status,subtotal,discount,tax,total,issued_at,due_date)
       VALUES ($1,$2,$3,$4,'paid',$5,$6,0,$7,$8,$9)`,
      [invoiceId, patientId, apptId, invoiceNumber, subtotal, discount, total, startsAt, dueDate.toISOString().split('T')[0]],
    )

    await client.query(
      `INSERT INTO "${schema}".invoice_items (id,invoice_id,service_id,description,quantity,unit_price,total)
       VALUES ($1,$2,$3,$4,1,$5,$5)`,
      [randomUUID(), invoiceId, svc.id, svc.name, subtotal],
    )

    const paidAt = new Date(startsAt.getTime() + 30 * 60_000)
    await client.query(
      `INSERT INTO "${schema}".payments (id,invoice_id,amount,method,paid_at)
       VALUES ($1,$2,$3,$4,$5)`,
      [randomUUID(), invoiceId, total, pick(['cash', 'cash', 'card']), paidAt],
    )

    todayRevenue += total
  }

  // ── Afternoon: scheduled appointments ─────────────────────────────────────
  for (const slot of AFTERNOON_SLOTS) {
    const svc       = pick(services)
    const patientId = pick(patientIds)
    const startsAt  = todayAt(slot.hour, slot.minute)
    const endsAt    = new Date(startsAt.getTime() + svc.duration_min * 60_000)

    await client.query(
      `INSERT INTO "${schema}".appointments
         (id,patient_id,doctor_id,service_id,starts_at,ends_at,status,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,'scheduled',$7)`,
      [randomUUID(), patientId, doctorId, svc.id, startsAt, endsAt, doctorId],
    )
  }

  console.log(`  ${MORNING_SLOTS.length} completed + ${AFTERNOON_SLOTS.length} scheduled today`)
  console.log(`  Today's revenue: PKR ${todayRevenue.toLocaleString()}`)
}

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL! })
  await client.connect()

  for (const c of CLINICS) {
    console.log(`\n── ${c.schema} ──`)
    await patchClinic(client, c.schema, c.prefix)
  }

  await client.end()
  console.log('\nPatch complete — refresh the dashboards!')
}

main().catch((e) => { console.error(e); process.exit(1) })
