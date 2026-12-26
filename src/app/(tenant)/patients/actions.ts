'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface PatientRow {
  id: string
  full_name: string
  email: string | null
  phone: string | null
  date_of_birth: string | null
  gender: string | null
  blood_type: string | null
  address: string | null
  allergies: string | null
  emergency_contact: string | null
  medical_history: string | null
  notes: string | null
  is_active: boolean
  created_at: string
  last_visit: string | null
}

async function getAuthorizedTenant() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  return { session, tenant }
}

export async function getPatients(): Promise<PatientRow[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<PatientRow[]>(
    `SELECT p.id, p.full_name, p.email, p.phone, p.date_of_birth, p.gender,
            p.blood_type, p.address, p.allergies, p.emergency_contact,
            p.medical_history, p.notes, p.is_active, p.created_at,
            (SELECT MAX(a.starts_at) FROM "${schema}".appointments a WHERE a.patient_id = p.id) AS last_visit
     FROM "${schema}".patients p
     WHERE p.is_active = true
     ORDER BY p.full_name`
  )
  return rows
}

export async function getPatient(id: string): Promise<PatientRow | null> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!id || typeof id !== 'string') throw new Error('Invalid patient ID')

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

export async function createPatient(formData: FormData): Promise<string> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  const fullName = (formData.get('full_name') as string | null)?.trim() || ''
  if (!fullName) throw new Error('Full name is required')

  const email = (formData.get('email') as string | null)?.trim() || null
  const phone = (formData.get('phone') as string | null)?.trim() || null
  const dateOfBirth = (formData.get('date_of_birth') as string | null)?.trim() || null
  const gender = (formData.get('gender') as string | null)?.trim() || null
  const bloodType = (formData.get('blood_type') as string | null)?.trim() || null
  const address = (formData.get('address') as string | null)?.trim() || null
  const allergies = (formData.get('allergies') as string | null)?.trim() || null
  const emergencyContact = (formData.get('emergency_contact') as string | null)?.trim() || null
  const medicalHistory = (formData.get('medical_history') as string | null)?.trim() || null
  const notes = (formData.get('notes') as string | null)?.trim() || null

  const rows = await prisma.$queryRawUnsafe<[{ id: string }]>(
    `INSERT INTO "${schema}".patients
       (full_name, email, phone, date_of_birth, gender, blood_type, address, allergies, emergency_contact, medical_history, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id`,
    fullName,
    email,
    phone,
    dateOfBirth || null,
    gender,
    bloodType,
    address,
    allergies,
    emergencyContact,
    medicalHistory,
    notes
  )

  revalidatePath('/patients')
  return rows[0].id
}

export async function updatePatient(id: string, formData: FormData): Promise<void> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!id || typeof id !== 'string') throw new Error('Invalid patient ID')

  const fullName = (formData.get('full_name') as string | null)?.trim() || ''
  if (!fullName) throw new Error('Full name is required')

  const email = (formData.get('email') as string | null)?.trim() || null
  const phone = (formData.get('phone') as string | null)?.trim() || null
  const dateOfBirth = (formData.get('date_of_birth') as string | null)?.trim() || null
  const gender = (formData.get('gender') as string | null)?.trim() || null
  const bloodType = (formData.get('blood_type') as string | null)?.trim() || null
  const address = (formData.get('address') as string | null)?.trim() || null
  const allergies = (formData.get('allergies') as string | null)?.trim() || null
  const emergencyContact = (formData.get('emergency_contact') as string | null)?.trim() || null
  const medicalHistory = (formData.get('medical_history') as string | null)?.trim() || null
  const notes = (formData.get('notes') as string | null)?.trim() || null

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".patients
     SET full_name = $2, email = $3, phone = $4, date_of_birth = $5,
         gender = $6, blood_type = $7, address = $8, allergies = $9,
         emergency_contact = $10, medical_history = $11, notes = $12,
         updated_at = now()
     WHERE id = $1`,
    id,
    fullName,
    email,
    phone,
    dateOfBirth || null,
    gender,
    bloodType,
    address,
    allergies,
    emergencyContact,
    medicalHistory,
    notes
  )

  revalidatePath('/patients')
  revalidatePath(`/patients/${id}`)
}
