'use server'

import { prisma } from '@/lib/db'
import {
  getAvailableSlots,
  type WorkingHourSlot,
  type ExistingAppointment,
  type TimeSlot,
} from '@/lib/scheduling/availability-engine'

export interface PublicDoctor {
  id: string
  name: string
  avatar_url: string | null
  specialization: string | null
  qualification: string | null
  experience_years: number | null
  bio: string | null
  languages: string | null
}

export interface PublicService {
  id: string
  name: string
  description: string | null
  duration_min: number
  price: number
}

export interface PublicBookingData {
  doctorId: string | null
  serviceId: string
  date: string
  startTime: string
  patientName: string
  patientEmail: string
  patientPhone: string
  notes: string | null
}

export async function getPublicDoctors(schema: string): Promise<PublicDoctor[]> {
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) return []

  const rows = await prisma.$queryRawUnsafe<PublicDoctor[]>(
    `SELECT id, name, avatar_url, specialization, qualification, experience_years, bio, languages
     FROM "${schema}".users
     WHERE role = 'doctor' AND is_active = true
     ORDER BY name`,
  )
  return rows
}

export interface BookingPatient {
  id: string
  name: string
  email: string
  phone: string
}

export async function getBookingPatient(schema: string, patientId: string): Promise<BookingPatient | null> {
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) return null
  if (!patientId) return null

  const rows = await prisma.$queryRawUnsafe<Array<{
    id: string
    full_name: string
    email: string | null
    phone: string | null
  }>>(
    `SELECT id, full_name, email, phone FROM "${schema}".patients WHERE id = $1 LIMIT 1`,
    patientId,
  )
  const p = rows[0]
  if (!p) return null
  return { id: p.id, name: p.full_name, email: p.email ?? '', phone: p.phone ?? '' }
}

export async function getPublicServices(schema: string): Promise<PublicService[]> {
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) return []

  const rows = await prisma.$queryRawUnsafe<PublicService[]>(
    `SELECT id, name, description, duration_min, price::float8 AS price
     FROM "${schema}".services
     WHERE is_active = true
     ORDER BY name`,
  )
  return rows
}

export async function getPublicAvailableSlots(
  schema: string,
  doctorId: string | null,
  date: string,
  serviceDuration: number,
): Promise<TimeSlot[]> {
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) return []
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return []

  const whQuery = doctorId
    ? `SELECT day_of_week, start_time, end_time, is_active
       FROM "${schema}".working_hours
       WHERE (doctor_id = $1 OR doctor_id IS NULL)
         AND is_active = true`
    : `SELECT day_of_week, start_time, end_time, is_active
       FROM "${schema}".working_hours
       WHERE doctor_id IS NULL
         AND is_active = true`

  const workingHoursRows = await prisma.$queryRawUnsafe<{
    day_of_week: number
    start_time: string
    end_time: string
    is_active: boolean
  }[]>(
    whQuery,
    ...(doctorId ? [doctorId] : []),
  )

  function formatTime(t: unknown): string {
    if (t instanceof Date) {
      const h = t.getUTCHours().toString().padStart(2, '0')
      const m = t.getUTCMinutes().toString().padStart(2, '0')
      return `${h}:${m}`
    }
    return String(t).slice(0, 5)
  }

  const workingHours: WorkingHourSlot[] = workingHoursRows.map((row) => ({
    dayOfWeek: row.day_of_week,
    startTime: formatTime(row.start_time),
    endTime: formatTime(row.end_time),
    isActive: row.is_active,
  }))

  const dayStart = `${date}T00:00:00.000Z`
  const dayEnd = `${date}T23:59:59.999Z`

  const existingRows = await prisma.$queryRawUnsafe<{
    starts_at: Date
    ends_at: Date
  }[]>(
    `SELECT starts_at, ends_at
     FROM "${schema}".appointments
     WHERE status != 'cancelled'
       AND starts_at >= $1 AND starts_at <= $2
       ${doctorId ? 'AND doctor_id = $3' : ''}`,
    ...(doctorId ? [dayStart, dayEnd, doctorId] : [dayStart, dayEnd]),
  )

  const existing: ExistingAppointment[] = existingRows.map((row) => ({
    startsAt: new Date(row.starts_at),
    endsAt: new Date(row.ends_at),
  }))

  return getAvailableSlots(workingHours, existing, date, serviceDuration)
}

export async function checkPatientEmail(
  schema: string,
  email: string,
): Promise<{ exists: boolean }> {
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) throw new Error('Invalid tenant')
  const normalized = email.trim().toLowerCase()
  const rows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `SELECT id FROM "${schema}".patients WHERE lower(email) = $1 LIMIT 1`,
    normalized,
  )
  return { exists: rows.length > 0 }
}

export async function getPatientPublicProfile(
  schema: string,
  email: string,
): Promise<{ name: string; phone: string } | null> {
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) return null
  const normalized = email.trim().toLowerCase()
  const rows = await prisma.$queryRawUnsafe<Array<{ full_name: string; phone: string | null }>>(
    `SELECT full_name, phone FROM "${schema}".patients WHERE lower(email) = $1 LIMIT 1`,
    normalized,
  )
  if (!rows[0]) return null
  return { name: rows[0].full_name, phone: rows[0].phone ?? '' }
}

export async function createPublicAppointment(
  schema: string,
  data: PublicBookingData,
): Promise<{ id: string; startsAt: string }> {
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) throw new Error('Invalid tenant')
  if (!data.patientName?.trim()) throw new Error('Patient name required')
  if (!data.patientEmail?.trim()) throw new Error('Patient email required')
  if (!data.patientPhone?.trim()) throw new Error('Patient phone required')
  if (!data.serviceId) throw new Error('Service required')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) throw new Error('Invalid date')
  if (!/^\d{2}:\d{2}$/.test(data.startTime)) throw new Error('Invalid time')

  // Fetch service duration
  const serviceRows = await prisma.$queryRawUnsafe<[{ duration_min: number }]>(
    `SELECT duration_min FROM "${schema}".services WHERE id = $1 AND is_active = true LIMIT 1`,
    data.serviceId,
  )
  if (!serviceRows[0]) throw new Error('Service not found')
  const durationMin = serviceRows[0].duration_min

  const startsAt = new Date(`${data.date}T${data.startTime}:00`)
  const endsAt = new Date(startsAt.getTime() + durationMin * 60_000)

  // Double-booking check
  if (data.doctorId) {
    const conflict = await prisma.$queryRawUnsafe<[{ count: string }]>(
      `SELECT COUNT(*) AS count
       FROM "${schema}".appointments
       WHERE doctor_id = $1
         AND status != 'cancelled'
         AND starts_at < $2
         AND ends_at > $3`,
      data.doctorId,
      endsAt.toISOString(),
      startsAt.toISOString(),
    )
    if (Number(conflict[0].count) > 0) {
      throw new Error('That time slot is no longer available. Please choose another.')
    }
  }

  // Find or create patient by email
  let patientId: string

  const existingPatient = await prisma.$queryRawUnsafe<[{ id: string }]>(
    `SELECT id FROM "${schema}".patients WHERE email = $1 LIMIT 1`,
    data.patientEmail.trim().toLowerCase(),
  )

  if (existingPatient[0]) {
    patientId = existingPatient[0].id
  } else {
    const newPatient = await prisma.$queryRawUnsafe<[{ id: string }]>(
      `INSERT INTO "${schema}".patients (full_name, email, phone)
       VALUES ($1, $2, $3)
       RETURNING id`,
      data.patientName.trim(),
      data.patientEmail.trim().toLowerCase(),
      data.patientPhone.trim(),
    )
    patientId = newPatient[0].id
  }

  // Create appointment
  const apptRows = await prisma.$queryRawUnsafe<[{ id: string; starts_at: string }]>(
    `INSERT INTO "${schema}".appointments
       (patient_id, doctor_id, service_id, starts_at, ends_at, status, notes)
     VALUES ($1, $2, $3, $4, $5, 'scheduled', $6)
     RETURNING id, starts_at`,
    patientId,
    data.doctorId ?? null,
    data.serviceId,
    startsAt.toISOString(),
    endsAt.toISOString(),
    data.notes?.trim() || null,
  )

  return { id: apptRows[0].id, startsAt: apptRows[0].starts_at }
}
