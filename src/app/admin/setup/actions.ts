'use server'

import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'

const setupSchema = z
  .object({
    name: z.string().min(1, 'Name is required'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export async function createSuperAdmin(
  data: FormData
): Promise<{ success: true } | { error: string }> {
  const raw = {
    name: data.get('name'),
    email: data.get('email'),
    password: data.get('password'),
    confirmPassword: data.get('confirmPassword'),
  }

  const result = setupSchema.safeParse(raw)
  if (!result.success) {
    const first = result.error.issues[0]
    return { error: first.message }
  }

  const { name, email, password } = result.data

  // Double-check no super admin exists
  const count = await prisma.superAdmin.count()
  if (count > 0) {
    return { error: 'Admin account already exists. Please sign in instead.' }
  }

  const passwordHash = await bcrypt.hash(password, 10)

  await prisma.superAdmin.create({
    data: { name, email, passwordHash },
  })

  return { success: true }
}
