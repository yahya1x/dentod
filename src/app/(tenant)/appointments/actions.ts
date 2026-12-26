'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'
import { transporter } from '@/lib/mailer'
import {
  appointmentConfirmedHtml, appointmentConfirmedText,
  appointmentCancelledHtml, appointmentCancelledText,
} from '@/lib/emails/appointment-status'

export interface AppointmentRow {
  id: string
  starts_at: string
  ends_at: string
  status: string
  notes: string | null
  patient_id: string
  patient_name: string
  service_name: string | null
  service_color: string | null
  duration_min: number | null
  doctor_id: string | null
  doctor_name: string | null
}

export interface DoctorRow {
  id: string
  name: string
  email: string
}

async function getAuthorizedTenant() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  return { session, tenant }
}

export async function getAppointments(
  startDate: string,
  endDate: string,
  doctorId?: string,
): Promise<AppointmentRow[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (doctorId) {
    const rows = await prisma.$queryRawUnsafe<AppointmentRow[]>(
      `SELECT
        a.id, a.starts_at, a.ends_at, a.status, a.notes,
        p.id AS patient_id, p.full_name AS patient_name,
        s.name AS service_name, s.color AS service_color, s.duration_min,
        u.id AS doctor_id, u.name AS doctor_name
      FROM "${schema}".appointments a
      LEFT JOIN "${schema}".patients p ON p.id = a.patient_id
      LEFT JOIN "${schema}".services s ON s.id = a.service_id
      LEFT JOIN "${schema}".users u ON u.id = a.doctor_id
      WHERE a.starts_at >= $1 AND a.starts_at < $2 AND a.doctor_id = $3
      ORDER BY a.starts_at`,
      startDate,
      endDate,
      doctorId,
    )
    return rows
  }

  const rows = await prisma.$queryRawUnsafe<AppointmentRow[]>(
    `SELECT
      a.id, a.starts_at, a.ends_at, a.status, a.notes,
      p.id AS patient_id, p.full_name AS patient_name,
      s.name AS service_name, s.color AS service_color, s.duration_min,
      u.id AS doctor_id, u.name AS doctor_name
    FROM "${schema}".appointments a
    LEFT JOIN "${schema}".patients p ON p.id = a.patient_id
    LEFT JOIN "${schema}".services s ON s.id = a.service_id
    LEFT JOIN "${schema}".users u ON u.id = a.doctor_id
    WHERE a.starts_at >= $1 AND a.starts_at < $2
    ORDER BY a.starts_at`,
    startDate,
    endDate,
  )
  return rows
}

export async function getDoctorsList(): Promise<DoctorRow[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<DoctorRow[]>(
    `SELECT id, name, email
     FROM "${schema}".users
     WHERE is_active = true AND role = 'doctor'
     ORDER BY name`,
  )
  return rows
}

const ALLOWED_STATUSES = ['scheduled', 'confirmed', 'completed', 'cancelled']

export async function updateAppointmentStatus(
  id: string,
  status: string,
): Promise<void> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!id || typeof id !== 'string') throw new Error('Invalid appointment ID')
  if (!ALLOWED_STATUSES.includes(status)) throw new Error('Invalid status')

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".appointments
     SET status = $2, updated_at = now()
     WHERE id = $1`,
    id,
    status,
  )

  revalidatePath('/appointments')

  // Send email on confirmed or cancelled
  if ((status === 'confirmed' || status === 'cancelled') && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const rows = await prisma.$queryRawUnsafe<[{
        starts_at: Date
        patient_name: string
        patient_email: string
        service_name: string | null
        doctor_name: string | null
      }]>(
        `SELECT
           a.starts_at,
           p.full_name AS patient_name,
           p.email     AS patient_email,
           s.name      AS service_name,
           u.name      AS doctor_name
         FROM "${schema}".appointments a
         LEFT JOIN "${schema}".patients p ON p.id = a.patient_id
         LEFT JOIN "${schema}".services s ON s.id = a.service_id
         LEFT JOIN "${schema}".users   u ON u.id = a.doctor_id
         WHERE a.id = $1
         LIMIT 1`,
        id,
      )

      const appt = rows[0]
      if (appt?.patient_email) {
        const subdomain = schema.replace(/^tenant_/, '').replace(/_/g, '-')
        const tenantInfo = await prisma.tenant.findFirst({
          where: { subdomain },
          select: { name: true, primaryColor: true },
        })

        const apptDate = new Date(appt.starts_at)
        const emailData = {
          clinicName:   tenantInfo?.name ?? 'The Clinic',
          primaryColor: tenantInfo?.primaryColor ?? '#0d9488',
          patientName:  appt.patient_name,
          serviceName:  appt.service_name ?? 'Appointment',
          doctorName:   appt.doctor_name ?? null,
          date: apptDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
          time: apptDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          bookingRef: id.slice(0, 8).toUpperCase(),
        }

        const isConfirmed = status === 'confirmed'
        await transporter.sendMail({
          from:    `"${emailData.clinicName}" <${process.env.SMTP_USER}>`,
          to:      appt.patient_email,
          subject: isConfirmed
            ? `Appointment Confirmed – ${emailData.clinicName}`
            : `Appointment Cancelled – ${emailData.clinicName}`,
          text: isConfirmed ? appointmentConfirmedText(emailData) : appointmentCancelledText(emailData),
          html: isConfirmed ? appointmentConfirmedHtml(emailData) : appointmentCancelledHtml(emailData),
        })
      }
    } catch (emailErr) {
      console.error('[appointment-status-email] Failed to send:', emailErr)
    }
  }
}
