'use server'

import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule, requireRole } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'

export interface CreateClinicalNoteData {
  appointmentId: string
  doctorId: string
  subjective: string
  objective: string
  assessment: string
  plan: string
}

export async function createClinicalNote(
  schema: string,
  data: CreateClinicalNoteData,
): Promise<string> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')

  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'clinical_notes')
  requireRole(session.user.role, ['doctor', 'clinic_admin'])

  if (!data.appointmentId || typeof data.appointmentId !== 'string')
    throw new Error('Appointment is required')
  if (!data.doctorId || typeof data.doctorId !== 'string')
    throw new Error('Doctor is required')

  // Verify appointment exists and get patient_id for revalidation
  const apptRows = await prisma.$queryRawUnsafe<[{ id: string; patient_id: string }]>(
    `SELECT id, patient_id FROM "${schema}".appointments WHERE id = $1 LIMIT 1`,
    data.appointmentId,
  )
  if (!apptRows[0]) throw new Error('Appointment not found')

  const rows = await prisma.$queryRawUnsafe<[{ id: string }]>(
    `INSERT INTO "${schema}".clinical_notes
       (appointment_id, doctor_id, subjective, objective, assessment, plan)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    data.appointmentId,
    data.doctorId,
    data.subjective.trim() || null,
    data.objective.trim() || null,
    data.assessment.trim() || null,
    data.plan.trim() || null,
  )

  revalidatePath(`/patients/${apptRows[0].patient_id}`)
  return rows[0].id
}
