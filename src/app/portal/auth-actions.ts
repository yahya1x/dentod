'use server'

import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { headers } from 'next/headers'
import { prisma } from '@/lib/db'
import { transporter } from '@/lib/mailer'
import { passwordResetHtml, passwordResetText } from '@/lib/emails/password-reset'

const SCHEMA_RE = /^tenant_[a-z0-9_]+$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function assertSchema(schema: string) {
  if (!schema || !SCHEMA_RE.test(schema)) throw new Error('Invalid tenant')
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export async function patientSignup(
  schema: string,
  data: { name: string; email: string; password: string; phone?: string },
): Promise<{ id: string; name: string; email: string }> {
  assertSchema(schema)

  const name = data.name?.trim()
  const email = data.email?.trim().toLowerCase()
  const password = data.password ?? ''
  const phone = data.phone?.trim() ?? null

  if (!name) throw new Error('Name is required')
  if (!email || !EMAIL_RE.test(email)) throw new Error('A valid email is required')
  if (password.length < 6) throw new Error('Password must be at least 6 characters')

  // Any existing patient row with this email blocks signup.
  const existing = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `SELECT id FROM "${schema}".patients WHERE lower(email) = $1 LIMIT 1`,
    email,
  )
  if (existing[0]) throw new Error('EMAIL_EXISTS')

  const passwordHash = await bcrypt.hash(password, 10)
  const rows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `INSERT INTO "${schema}".patients (full_name, email, password_hash, phone)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    name,
    email,
    passwordHash,
    phone,
  )

  return { id: rows[0].id, name, email }
}

export async function requestPatientPasswordReset(
  schema: string,
  rawEmail: string,
): Promise<{ ok: true }> {
  assertSchema(schema)

  const email = rawEmail?.trim().toLowerCase()
  // Always succeed to avoid leaking which emails exist.
  if (!email || !EMAIL_RE.test(email)) return { ok: true }

  try {
    const patients = await prisma.$queryRawUnsafe<Array<{ id: string; full_name: string; email: string }>>(
      `SELECT id, full_name, email FROM "${schema}".patients
       WHERE lower(email) = $1 AND is_active = true AND password_hash IS NOT NULL
       LIMIT 1`,
      email,
    )
    const patient = patients[0]
    if (!patient) return { ok: true }

    const token = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, '')
    const tokenHash = hashToken(token)
    const expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    await prisma.$executeRawUnsafe(
      `UPDATE "${schema}".patients
       SET reset_token = $1, reset_token_expires = $2, updated_at = now()
       WHERE id = $3`,
      tokenHash,
      expires.toISOString(),
      patient.id,
    )

    const h = await headers()
    const host = h.get('host') ?? ''
    const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
    const clinicName = h.get('x-tenant-name') ?? 'Clinic'
    const primaryColor = h.get('x-tenant-primary') ?? '#6366f1'
    const resetUrl = `${proto}://${host}/portal/reset-password?token=${token}`

    const emailData = { clinicName, primaryColor, patientName: patient.full_name, resetUrl }
    await transporter.sendMail({
      from: `"${clinicName}" <${process.env.SMTP_USER}>`,
      to: patient.email,
      subject: `Reset your password – ${clinicName}`,
      text: passwordResetText(emailData),
      html: passwordResetHtml(emailData),
    })
  } catch (err) {
    console.error('[patient-password-reset] Failed:', err)
  }

  return { ok: true }
}

export async function resetPatientPassword(
  schema: string,
  token: string,
  newPassword: string,
): Promise<{ ok: true }> {
  assertSchema(schema)

  if (!token) throw new Error('Invalid or expired reset link')
  if ((newPassword ?? '').length < 6) throw new Error('Password must be at least 6 characters')

  const tokenHash = hashToken(token)
  const patients = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `SELECT id FROM "${schema}".patients
     WHERE reset_token = $1 AND reset_token_expires > now()
     LIMIT 1`,
    tokenHash,
  )
  const patient = patients[0]
  if (!patient) throw new Error('Invalid or expired reset link')

  const passwordHash = await bcrypt.hash(newPassword, 10)
  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".patients
     SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL, updated_at = now()
     WHERE id = $2`,
    passwordHash,
    patient.id,
  )

  return { ok: true }
}
