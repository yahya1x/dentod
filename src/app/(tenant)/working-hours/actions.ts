'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule, requireRole } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface WorkingHourEntry {
  dayOfWeek: number   // 0-6
  startTime: string   // "09:00"
  endTime: string     // "17:00"
  isActive: boolean   // false = day off
}

export interface WorkingHourRow {
  id: string
  doctor_id: string | null
  day_of_week: number
  start_time: string
  end_time: string
  is_active: boolean
}

export interface DoctorRow {
  id: string
  name: string
}

async function getAuthorizedTenant() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireRole(session.user.role, ['clinic_admin'])
  requireModule(tenant.modules, 'booking_portal')
  return tenant
}

export async function getWorkingHours(): Promise<WorkingHourRow[]> {
  const tenant = await getAuthorizedTenant()
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<WorkingHourRow[]>(
    `SELECT id, doctor_id, day_of_week, start_time, end_time, is_active
     FROM "${schema}".working_hours
     ORDER BY doctor_id NULLS FIRST, day_of_week`,
  )
  return rows
}

export async function getDoctors(): Promise<DoctorRow[]> {
  const tenant = await getAuthorizedTenant()
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<DoctorRow[]>(
    `SELECT id, name
     FROM "${schema}".users
     WHERE role = 'doctor' AND is_active = true
     ORDER BY name`,
  )
  return rows
}

export async function saveWorkingHours(
  doctorId: string | null,
  hours: WorkingHourEntry[],
) {
  const tenant = await getAuthorizedTenant()
  const schema = tenant.schema

  // Validate hours array
  for (const h of hours) {
    if (h.dayOfWeek < 0 || h.dayOfWeek > 6) throw new Error('Invalid day of week')
    if (!/^\d{2}:\d{2}$/.test(h.startTime)) throw new Error('Invalid start time')
    if (!/^\d{2}:\d{2}$/.test(h.endTime)) throw new Error('Invalid end time')
  }

  // Delete existing rows for this doctor_id (NULL = clinic default)
  if (doctorId === null) {
    await prisma.$executeRawUnsafe(
      `DELETE FROM "${schema}".working_hours WHERE doctor_id IS NULL`,
    )
  } else {
    await prisma.$executeRawUnsafe(
      `DELETE FROM "${schema}".working_hours WHERE doctor_id = $1`,
      doctorId,
    )
  }

  // Insert new rows
  for (const h of hours) {
    if (doctorId === null) {
      await prisma.$executeRawUnsafe(
        `INSERT INTO "${schema}".working_hours (doctor_id, day_of_week, start_time, end_time, is_active)
         VALUES (NULL, $1, $2, $3, $4)`,
        h.dayOfWeek,
        h.startTime,
        h.endTime,
        h.isActive,
      )
    } else {
      await prisma.$executeRawUnsafe(
        `INSERT INTO "${schema}".working_hours (doctor_id, day_of_week, start_time, end_time, is_active)
         VALUES ($1, $2, $3, $4, $5)`,
        doctorId,
        h.dayOfWeek,
        h.startTime,
        h.endTime,
        h.isActive,
      )
    }
  }

  revalidatePath('/working-hours')
}
