'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/db'

const moduleSchema = z.object({
  key: z
    .string()
    .min(1, 'Key is required')
    .regex(/^[a-z][a-z0-9_]*$/, 'Key must start with a letter and contain only lowercase letters, numbers, and underscores'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  icon: z.string().optional(),
  category: z.enum(['core', 'clinical', 'billing']),
  sortOrder: z.coerce.number().default(0),
})

const updateModuleSchema = moduleSchema.omit({ key: true })

export async function createModule(
  formData: FormData
): Promise<{ success: true } | { error: string }> {
  const raw = {
    key: formData.get('key'),
    name: formData.get('name'),
    description: formData.get('description'),
    icon: formData.get('icon') || undefined,
    category: formData.get('category'),
    sortOrder: formData.get('sortOrder'),
  }

  const result = moduleSchema.safeParse(raw)
  if (!result.success) {
    const first = result.error.issues[0]
    return { error: first.message }
  }

  const { key, name, description, icon, category, sortOrder } = result.data

  const existing = await prisma.module.findUnique({ where: { key } })
  if (existing) {
    return { error: `A module with key "${key}" already exists.` }
  }

  await prisma.module.create({
    data: { key, name, description, icon, category, sortOrder },
  })

  revalidatePath('/admin/modules')
  return { success: true }
}

export async function updateModule(
  id: string,
  formData: FormData
): Promise<{ success: true } | { error: string }> {
  const raw = {
    name: formData.get('name'),
    description: formData.get('description'),
    icon: formData.get('icon') || undefined,
    category: formData.get('category'),
    sortOrder: formData.get('sortOrder'),
  }

  const result = updateModuleSchema.safeParse(raw)
  if (!result.success) {
    const first = result.error.issues[0]
    return { error: first.message }
  }

  const { name, description, icon, category, sortOrder } = result.data

  await prisma.module.update({
    where: { id },
    data: { name, description, icon, category, sortOrder },
  })

  revalidatePath('/admin/modules')
  return { success: true }
}
