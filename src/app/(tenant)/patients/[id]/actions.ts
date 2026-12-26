import { prisma } from '@/lib/db'
import type { PatientRow } from '../actions'

export interface AppointmentDetailRow {
  id: string
  starts_at: string
  ends_at: string
  status: string
  notes: string | null
  service_name: string | null
  doctor_name: string | null
}

export interface ClinicalNoteRow {
  id: string
  subjective: string | null
  objective: string | null
  assessment: string | null
  plan: string | null
  created_at: string
  doctor_name: string | null
  appointment_date: string
}

export async function getPatientDetail(
  schema: string,
  id: string
): Promise<PatientRow | null> {
  if (!id || typeof id !== 'string') return null

  const rows = await prisma.$queryRawUnsafe<PatientRow[]>(
    `SELECT p.id, p.full_name, p.email, p.phone, p.date_of_birth, p.gender,
            p.blood_type, p.address, p.allergies, p.emergency_contact,
            p.medical_history, p.notes, p.is_active, p.created_at,
            (SELECT MAX(a.starts_at) FROM "${schema}".appointments a WHERE a.patient_id = p.id) AS last_visit
     FROM "${schema}".patients p
     WHERE p.id = $1
     LIMIT 1`,
    id
  )
  return rows[0] ?? null
}

export async function getPatientAppointments(
  schema: string,
  patientId: string
): Promise<AppointmentDetailRow[]> {
  const rows = await prisma.$queryRawUnsafe<AppointmentDetailRow[]>(
    `SELECT
       a.id, a.starts_at, a.ends_at, a.status, a.notes,
       s.name AS service_name,
       u.name AS doctor_name
     FROM "${schema}".appointments a
     LEFT JOIN "${schema}".services s ON s.id = a.service_id
     LEFT JOIN "${schema}".users u ON u.id = a.doctor_id
     WHERE a.patient_id = $1
     ORDER BY a.starts_at DESC`,
    patientId
  )
  return rows
}

export async function getPatientClinicalNotes(
  schema: string,
  patientId: string
): Promise<ClinicalNoteRow[]> {
  const rows = await prisma.$queryRawUnsafe<ClinicalNoteRow[]>(
    `SELECT
       cn.id, cn.subjective, cn.objective, cn.assessment, cn.plan, cn.created_at,
       u.name AS doctor_name,
       a.starts_at AS appointment_date
     FROM "${schema}".clinical_notes cn
     JOIN "${schema}".appointments a ON a.id = cn.appointment_id
     LEFT JOIN "${schema}".users u ON u.id = cn.doctor_id
     WHERE a.patient_id = $1
     ORDER BY cn.created_at DESC`,
    patientId
  )
  return rows
}
