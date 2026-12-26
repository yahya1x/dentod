'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/db'

export async function markAsRead(id: string): Promise<{ success: true } | { error: string }> {
  await prisma.contactSubmission.update({
    where: { id },
    data: { read: true },
  })
  revalidatePath('/admin/contact')
  return { success: true }
}

export async function markAsUnread(id: string): Promise<{ success: true } | { error: string }> {
  await prisma.contactSubmission.update({
    where: { id },
    data: { read: false },
  })
  revalidatePath('/admin/contact')
  return { success: true }
}

export async function deleteSubmission(id: string): Promise<{ success: true } | { error: string }> {
  await prisma.contactSubmission.delete({ where: { id } })
  revalidatePath('/admin/contact')
  return { success: true }
}
