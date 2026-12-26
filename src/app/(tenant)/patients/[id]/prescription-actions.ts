'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface MedicationItem {
  drug: string
  dosage: string
  frequency: string
  duration: string
  notes?: string
}

export interface PrescriptionRow {
  id: string
  patient_id: string
  appointment_id: string | null
  doctor_id: string | null
  medications: MedicationItem[]
  notes: string | null
  issued_at: string
  doctor_name: string | null
  appointment_date: string | null
}

export async function getPrescriptions(patientId: string): Promise<PrescriptionRow[]> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'prescriptions')
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<Array<Omit<PrescriptionRow, 'medications'> & { medications: string }>>(
    `SELECT
       p.id,
       p.patient_id,
       p.appointment_id,
       p.doctor_id,
       p.medications::text AS medications,
       p.notes,
       p.issued_at::text,
       u.name AS doctor_name,
       a.starts_at::text AS appointment_date
     FROM "${schema}".prescriptions p
     LEFT JOIN "${schema}".users u ON u.id = p.doctor_id
     LEFT JOIN "${schema}".appointments a ON a.id = p.appointment_id
     WHERE p.patient_id = $1
     ORDER BY p.issued_at DESC`,
    patientId
  )

  return rows.map((r) => ({
    ...r,
    medications: typeof r.medications === 'string'
      ? (JSON.parse(r.medications) as MedicationItem[])
      : (r.medications as unknown as MedicationItem[]),
  }))
}

export async function createPrescription(
  patientId: string,
  appointmentId: string | null,
  medications: MedicationItem[],
  notes: string | null
): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'prescriptions')
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `INSERT INTO "${schema}".prescriptions (patient_id, appointment_id, doctor_id, medications, notes)
     VALUES ($1, $2, $3, $4::jsonb, $5)`,
    patientId,
    appointmentId ?? null,
    session.user.id,
    JSON.stringify(medications),
    notes ?? null
  )

  revalidatePath('/patients')
}

export async function deletePrescription(prescriptionId: string): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'prescriptions')
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `DELETE FROM "${schema}".prescriptions WHERE id = $1`,
    prescriptionId
  )

  revalidatePath('/patients')
}
