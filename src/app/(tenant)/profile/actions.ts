'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'

export interface ProfileData {
  id: string
  name: string
  email: string
  role: string
  avatar_url: string | null
  specialization: string | null
  qualification: string | null
  experience_years: number | null
  bio: string | null
  languages: string | null
}

async function getSessionAndSchema() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  return { userId: session.user.id, schema: tenant.schema }
}

export async function getMyProfile(): Promise<ProfileData> {
  const { userId, schema } = await getSessionAndSchema()

  const rows = await prisma.$queryRawUnsafe<[ProfileData]>(
    `SELECT id, name, email, role, avatar_url,
            specialization, qualification, experience_years, bio, languages
     FROM "${schema}".users
     WHERE id = $1
     LIMIT 1`,
    userId,
  )
  if (!rows[0]) throw new Error('Profile not found')
  return rows[0]
}

export async function updateProfile(formData: FormData): Promise<void> {
  const { userId, schema } = await getSessionAndSchema()

  const name           = (formData.get('name') as string)?.trim()
  const specialization = (formData.get('specialization') as string)?.trim() || null
  const qualification  = (formData.get('qualification') as string)?.trim() || null
  const experienceRaw  = formData.get('experience_years') as string
  const experience_years = experienceRaw ? parseInt(experienceRaw, 10) : null
  const bio            = (formData.get('bio') as string)?.trim() || null
  const languages      = (formData.get('languages') as string)?.trim() || null

  if (!name) throw new Error('Name is required')

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".users
     SET name = $1, specialization = $2, qualification = $3,
         experience_years = $4, bio = $5, languages = $6, updated_at = now()
     WHERE id = $7`,
    name, specialization, qualification,
    experience_years, bio, languages,
    userId,
  )

  revalidatePath('/profile')
}

export async function changePassword(formData: FormData): Promise<void> {
  const { userId, schema } = await getSessionAndSchema()

  const current = (formData.get('currentPassword') as string)?.trim()
  const next    = (formData.get('newPassword') as string)?.trim()
  const confirm = (formData.get('confirmPassword') as string)?.trim()

  if (!current || !next || !confirm) throw new Error('All password fields are required')
  if (next.length < 8) throw new Error('New password must be at least 8 characters')
  if (next !== confirm) throw new Error('New passwords do not match')

  const rows = await prisma.$queryRawUnsafe<[{ password_hash: string }]>(
    `SELECT password_hash FROM "${schema}".users WHERE id = $1 LIMIT 1`,
    userId,
  )
  if (!rows[0]) throw new Error('User not found')

  const valid = await bcrypt.compare(current, rows[0].password_hash)
  if (!valid) throw new Error('Current password is incorrect')

  const newHash = await bcrypt.hash(next, 10)
  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".users SET password_hash = $1, updated_at = now() WHERE id = $2`,
    newHash, userId,
  )
}
