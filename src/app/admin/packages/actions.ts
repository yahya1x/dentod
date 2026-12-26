'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/db'

const packageSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  moduleKeys: z.array(z.string()),
})

export async function createPackage(
  data: unknown
): Promise<{ success: true } | { error: string }> {
  const result = packageSchema.safeParse(data)
  if (!result.success) {
    const first = result.error.issues[0]
    return { error: first.message }
  }

  const { name, description, moduleKeys } = result.data

  const existing = await prisma.package.findUnique({ where: { name } })
  if (existing) {
    return { error: `A package named "${name}" already exists.` }
  }

  await prisma.$transaction([
    prisma.package.create({
      data: {
        name,
        description: description || null,
        modules: {
          create: moduleKeys.map((key) => ({ moduleKey: key })),
        },
      },
    }),
  ])

  revalidatePath('/admin/packages')
  return { success: true }
}

export async function updatePackage(
  id: string,
  data: unknown
): Promise<{ success: true } | { error: string }> {
  const result = packageSchema.safeParse(data)
  if (!result.success) {
    const first = result.error.issues[0]
    return { error: first.message }
  }

  const { name, description, moduleKeys } = result.data

  const existing = await prisma.package.findFirst({
    where: { name, NOT: { id } },
  })
  if (existing) {
    return { error: `A package named "${name}" already exists.` }
  }

  await prisma.$transaction([
    prisma.packageModule.deleteMany({ where: { packageId: id } }),
    prisma.package.update({
      where: { id },
      data: {
        name,
        description: description || null,
        modules: {
          create: moduleKeys.map((key) => ({ moduleKey: key })),
        },
      },
    }),
  ])

  revalidatePath('/admin/packages')
  return { success: true }
}

export async function deletePackage(
  id: string
): Promise<{ success: true } | { error: string }> {
  const pkg = await prisma.package.findUnique({
    where: { id },
    include: { _count: { select: { tenants: true } } },
  })

  if (!pkg) {
    return { error: 'Package not found.' }
  }

  if (pkg._count.tenants > 0) {
    return {
      error: `Reassign ${pkg._count.tenants} tenant${pkg._count.tenants === 1 ? '' : 's'} before deleting.`,
    }
  }

  await prisma.package.delete({ where: { id } })

  revalidatePath('/admin/packages')
  return { success: true }
}
