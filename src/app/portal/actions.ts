'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'

const SCHEMA_RE = /^tenant_[a-z0-9_]+$/

export interface PatientBooking {
  id: string
  starts_at: string
  ends_at: string
  status: string
  notes: string | null
  service_id: string | null
  service_name: string | null
  duration_min: number | null
  doctor_id: string | null
  doctor_name: string | null
}

async function requirePatient(): Promise<{ schema: string; patientId: string }> {
  const session = await auth()
  const user = session?.user
  if (!user || user.role !== 'patient' || !user.tenantSchema) {
    throw new Error('Not authorized')
  }
  if (!SCHEMA_RE.test(user.tenantSchema)) throw new Error('Invalid tenant')
  return { schema: user.tenantSchema, patientId: user.id }
}

export async function getPatientBookings(): Promise<PatientBooking[]> {
  const { schema, patientId } = await requirePatient()

  const rows = await prisma.$queryRawUnsafe<PatientBooking[]>(
    `SELECT a.id,
            a.starts_at,
            a.ends_at,
            a.status,
            a.notes,
            a.service_id,
            s.name         AS service_name,
            s.duration_min AS duration_min,
            a.doctor_id,
            u.name         AS doctor_name
     FROM "${schema}".appointments a
     LEFT JOIN "${schema}".services s ON s.id = a.service_id
     LEFT JOIN "${schema}".users u    ON u.id = a.doctor_id
     WHERE a.patient_id = $1
     ORDER BY a.starts_at DESC`,
    patientId,
  )
  return rows
}

export async function cancelPatientBooking(appointmentId: string): Promise<{ ok: true }> {
  const { schema, patientId } = await requirePatient()
  if (!appointmentId) throw new Error('Missing appointment')

  // Ownership check
  const owned = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `SELECT id FROM "${schema}".appointments WHERE id = $1 AND patient_id = $2 LIMIT 1`,
    appointmentId,
    patientId,
  )
  if (!owned[0]) throw new Error('Booking not found')

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".appointments SET status = 'cancelled', updated_at = now() WHERE id = $1`,
    appointmentId,
  )

  revalidatePath('/portal')
  return { ok: true }
}

export async function reschedulePatientBooking(
  appointmentId: string,
  date: string,
  startTime: string,
): Promise<{ ok: true }> {
  const { schema, patientId } = await requirePatient()
  if (!appointmentId) throw new Error('Missing appointment')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Invalid date')
  if (!/^\d{2}:\d{2}$/.test(startTime)) throw new Error('Invalid time')

  // Ownership + fetch service/doctor
  const rows = await prisma.$queryRawUnsafe<Array<{
    id: string
    doctor_id: string | null
    service_id: string | null
    duration_min: number | null
  }>>(
    `SELECT a.id, a.doctor_id, a.service_id, s.duration_min
     FROM "${schema}".appointments a
     LEFT JOIN "${schema}".services s ON s.id = a.service_id
     WHERE a.id = $1 AND a.patient_id = $2
     LIMIT 1`,
    appointmentId,
    patientId,
  )
  const appt = rows[0]
  if (!appt) throw new Error('Booking not found')

  const durationMin = appt.duration_min ?? 30
  const startsAt = new Date(`${date}T${startTime}:00`)
  const endsAt = new Date(startsAt.getTime() + durationMin * 60_000)

  // Double-booking check (same doctor), excluding this appointment
  if (appt.doctor_id) {
    const conflict = await prisma.$queryRawUnsafe<[{ count: string }]>(
      `SELECT COUNT(*) AS count
       FROM "${schema}".appointments
       WHERE doctor_id = $1
         AND id <> $2
         AND status != 'cancelled'
         AND starts_at < $3
         AND ends_at > $4`,
      appt.doctor_id,
      appointmentId,
      endsAt.toISOString(),
      startsAt.toISOString(),
    )
    if (Number(conflict[0].count) > 0) {
      throw new Error('That time slot is no longer available. Please choose another.')
    }
  }

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".appointments
     SET starts_at = $1, ends_at = $2, status = 'scheduled', updated_at = now()
     WHERE id = $3`,
    startsAt.toISOString(),
    endsAt.toISOString(),
    appointmentId,
  )

  revalidatePath('/portal')
  return { ok: true }
}
