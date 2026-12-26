'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'
import {
  getAvailableSlots,
  type WorkingHourSlot,
  type ExistingAppointment,
  type TimeSlot,
} from '@/lib/scheduling/availability-engine'

export interface PatientSearchResult {
  id: string
  full_name: string
  email: string | null
  phone: string | null
}

export interface ServiceOption {
  id: string
  name: string
  duration_min: number
  price: number
  color: string | null
}

export interface DoctorOption {
  id: string
  name: string
}

export interface CreateAppointmentData {
  patientId: string
  serviceId: string
  doctorId: string | null
  date: string
  startTime: string
  notes: string | null
}

async function getAuthorizedTenant() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  return { session, tenant }
}

export async function searchPatients(
  query: string,
): Promise<PatientSearchResult[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  const trimmed = query.trim()
  if (!trimmed) return []

  const like = `%${trimmed}%`

  const rows = await prisma.$queryRawUnsafe<PatientSearchResult[]>(
    `SELECT id, full_name, email, phone
     FROM "${schema}".patients
     WHERE is_active = true AND (
       full_name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1
     )
     ORDER BY full_name
     LIMIT 10`,
    like,
  )
  return rows
}

export async function getActiveServices(): Promise<ServiceOption[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<ServiceOption[]>(
    `SELECT id, name, duration_min, price::float8 AS price, color
     FROM "${schema}".services
     WHERE is_active = true
     ORDER BY name`,
  )
  return rows
}

export async function getActiveDoctors(): Promise<DoctorOption[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<DoctorOption[]>(
    `SELECT id, name
     FROM "${schema}".users
     WHERE is_active = true AND role = 'doctor'
     ORDER BY name`,
  )
  return rows
}

export async function getAvailableSlotsForDate(
  date: string,
  doctorId: string | null,
  serviceDuration: number,
): Promise<TimeSlot[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  // Validate date format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Invalid date format')
  }

  // Fetch working hours (doctor-specific if doctorId, else clinic-wide null rows)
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

  // Fetch existing appointments on this date for this doctor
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
       ${doctorId ? "AND doctor_id = $3" : ""}`,
    ...(doctorId ? [dayStart, dayEnd, doctorId] : [dayStart, dayEnd]),
  )

  const existing: ExistingAppointment[] = existingRows.map((row) => ({
    startsAt: new Date(row.starts_at),
    endsAt: new Date(row.ends_at),
  }))

  return getAvailableSlots(workingHours, existing, date, serviceDuration)
}

export async function createAppointment(
  data: CreateAppointmentData,
): Promise<string> {
  const { session, tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!data.patientId || typeof data.patientId !== 'string')
    throw new Error('Invalid patient ID')
  if (!data.serviceId || typeof data.serviceId !== 'string')
    throw new Error('Invalid service ID')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date))
    throw new Error('Invalid date')
  if (!/^\d{2}:\d{2}$/.test(data.startTime))
    throw new Error('Invalid time')

  // Fetch service duration
  const serviceRows = await prisma.$queryRawUnsafe<[{ duration_min: number }]>(
    `SELECT duration_min FROM "${schema}".services WHERE id = $1 LIMIT 1`,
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
      throw new Error('Time slot is no longer available')
    }
  }

  const rows = await prisma.$queryRawUnsafe<[{ id: string }]>(
    `INSERT INTO "${schema}".appointments
       (patient_id, doctor_id, service_id, starts_at, ends_at, status, notes, created_by)
     VALUES ($1, $2, $3, $4, $5, 'scheduled', $6, $7)
     RETURNING id`,
    data.patientId,
    data.doctorId ?? null,
    data.serviceId,
    startsAt.toISOString(),
    endsAt.toISOString(),
    data.notes ?? null,
    session.user.id,
  )

  revalidatePath('/appointments')
  return rows[0].id
}
