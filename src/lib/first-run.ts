import { prisma } from '@/lib/db'

export async function isFirstRun(): Promise<boolean> {
  const count = await prisma.superAdmin.count()
  return count === 0
}
