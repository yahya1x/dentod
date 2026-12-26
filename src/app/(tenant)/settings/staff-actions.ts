'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireRole } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'

export interface StaffRow {
  id: string
  name: string
  email: string
  role: string
  is_active: boolean
  created_at: string
}

async function getAuthorizedTenant() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireRole(session.user.role, ['clinic_admin'])
  return { session, tenant }
}

export async function getStaff(): Promise<StaffRow[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<StaffRow[]>(
    `SELECT id, name, email, role, is_active, created_at::text
     FROM "${schema}".users
     ORDER BY created_at ASC`,
  )
  return rows.map((r) => ({ ...r, is_active: Boolean(r.is_active) }))
}

const ALLOWED_ROLES = ['doctor', 'receptionist', 'billing_staff', 'clinic_admin']

export async function createStaff(
  name: string,
  email: string,
  password: string,
  role: string,
): Promise<void> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!name.trim()) throw new Error('Name is required')
  if (!email.trim()) throw new Error('Email is required')
  if (!password || password.length < 6) throw new Error('Password must be at least 6 characters')
  if (!ALLOWED_ROLES.includes(role)) throw new Error('Invalid role')

  const emailLower = email.trim().toLowerCase()

  // Check duplicate email
  const existing = await prisma.$queryRawUnsafe<{ id: string }[]>(
    `SELECT id FROM "${schema}".users WHERE email = $1 LIMIT 1`,
    emailLower,
  )
  if (existing.length > 0) throw new Error('A user with this email already exists')

  const passwordHash = await bcrypt.hash(password, 10)

  await prisma.$executeRawUnsafe(
    `INSERT INTO "${schema}".users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)`,
    name.trim(),
    emailLower,
    passwordHash,
    role,
  )

  revalidatePath('/settings')
}

export async function updateStaff(
  staffId: string,
  name: string,
  email: string,
  role: string,
  newPassword: string | null,
): Promise<void> {
  const { session, tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!name.trim()) throw new Error('Name is required')
  if (!email.trim()) throw new Error('Email is required')
  if (!ALLOWED_ROLES.includes(role)) throw new Error('Invalid role')

  // Prevent self-demotion from clinic_admin
  if (staffId === session.user.id && role !== 'clinic_admin') {
    throw new Error('You cannot change your own role')
  }

  const emailLower = email.trim().toLowerCase()

  // Check duplicate email (exclude self)
  const existing = await prisma.$queryRawUnsafe<{ id: string }[]>(
    `SELECT id FROM "${schema}".users WHERE email = $1 AND id != $2 LIMIT 1`,
    emailLower,
    staffId,
  )
  if (existing.length > 0) throw new Error('A user with this email already exists')

  if (newPassword && newPassword.length >= 6) {
    const passwordHash = await bcrypt.hash(newPassword, 10)
    await prisma.$executeRawUnsafe(
      `UPDATE "${schema}".users
       SET name = $1, email = $2, role = $3, password_hash = $4, updated_at = now()
       WHERE id = $5`,
      name.trim(),
      emailLower,
      role,
      passwordHash,
      staffId,
    )
  } else {
    await prisma.$executeRawUnsafe(
      `UPDATE "${schema}".users
       SET name = $1, email = $2, role = $3, updated_at = now()
       WHERE id = $4`,
      name.trim(),
      emailLower,
      role,
      staffId,
    )
  }

  revalidatePath('/settings')
}

export async function toggleStaffActive(staffId: string): Promise<void> {
  const { session, tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  // Prevent self-deactivation
  if (staffId === session.user.id) {
    throw new Error('You cannot deactivate yourself')
  }

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".users
     SET is_active = NOT is_active, updated_at = now()
     WHERE id = $1`,
    staffId,
  )

  revalidatePath('/settings')
}
