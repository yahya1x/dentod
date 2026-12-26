'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface TreatmentPlanRow {
  id: string
  patient_id: string
  title: string
  description: string | null
  status: string
  created_by: string | null
  created_at: string
  doctor_name: string | null
  total_sessions: number
  completed_sessions: number
}

export interface TreatmentSessionRow {
  id: string
  plan_id: string
  appointment_id: string | null
  session_number: number
  notes: string | null
  status: string
  completed_at: string | null
  appointment_date: string | null
}

export async function getTreatmentPlans(patientId: string): Promise<TreatmentPlanRow[]> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'treatment_plans')
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<TreatmentPlanRow[]>(
    `SELECT
       tp.id,
       tp.patient_id,
       tp.title,
       tp.description,
       tp.status,
       tp.created_by,
       tp.created_at::text,
       u.name AS doctor_name,
       (SELECT COUNT(*)::int FROM "${schema}".treatment_sessions ts WHERE ts.plan_id = tp.id) AS total_sessions,
       (SELECT COUNT(*)::int FROM "${schema}".treatment_sessions ts WHERE ts.plan_id = tp.id AND ts.status = 'completed') AS completed_sessions
     FROM "${schema}".treatment_plans tp
     LEFT JOIN "${schema}".users u ON u.id = tp.created_by
     WHERE tp.patient_id = $1
     ORDER BY tp.created_at DESC`,
    patientId
  )
  return rows
}

export async function createTreatmentPlan(
  patientId: string,
  title: string,
  description: string | null,
  status: string,
  sessionsCount: number
): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'treatment_plans')
  const schema = tenant.schema

  const plans = await prisma.$queryRawUnsafe<{ id: string }[]>(
    `INSERT INTO "${schema}".treatment_plans (patient_id, title, description, status, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    patientId,
    title,
    description ?? null,
    status,
    session.user.id
  )

  const planId = plans[0].id
  const count = Math.max(1, Math.min(20, sessionsCount))

  for (let i = 1; i <= count; i++) {
    await prisma.$executeRawUnsafe(
      `INSERT INTO "${schema}".treatment_sessions (plan_id, session_number, status)
       VALUES ($1, $2, 'pending')`,
      planId,
      i
    )
  }

  revalidatePath('/patients')
}

export async function updateTreatmentPlan(
  planId: string,
  title: string,
  description: string | null,
  status: string
): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'treatment_plans')
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".treatment_plans
     SET title = $1, description = $2, status = $3, updated_at = now()
     WHERE id = $4`,
    title,
    description ?? null,
    status,
    planId
  )

  revalidatePath('/patients')
}

export async function getTreatmentSessions(planId: string): Promise<TreatmentSessionRow[]> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'treatment_plans')
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<TreatmentSessionRow[]>(
    `SELECT
       ts.id,
       ts.plan_id,
       ts.appointment_id,
       ts.session_number,
       ts.notes,
       ts.status,
       ts.completed_at::text,
       a.starts_at::text AS appointment_date
     FROM "${schema}".treatment_sessions ts
     LEFT JOIN "${schema}".appointments a ON a.id = ts.appointment_id
     WHERE ts.plan_id = $1
     ORDER BY ts.session_number`,
    planId
  )
  return rows
}

export async function completeSession(sessionId: string): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'treatment_plans')
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".treatment_sessions
     SET status = 'completed', completed_at = now(), updated_at = now()
     WHERE id = $1`,
    sessionId
  )

  revalidatePath('/patients')
}

export async function linkSessionToAppointment(
  sessionId: string,
  appointmentId: string
): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'treatment_plans')
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".treatment_sessions
     SET appointment_id = $1, updated_at = now()
     WHERE id = $2`,
    appointmentId,
    sessionId
  )

  revalidatePath('/patients')
}

export async function updateSessionNotes(sessionId: string, notes: string): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'treatment_plans')
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".treatment_sessions
     SET notes = $1, updated_at = now()
     WHERE id = $2`,
    notes,
    sessionId
  )

  revalidatePath('/patients')
}
