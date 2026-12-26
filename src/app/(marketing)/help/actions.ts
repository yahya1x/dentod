'use server'

import { prisma } from '@/lib/db'

export async function rateArticle(
  slug: string,
  helpful: boolean,
): Promise<{ success: true } | { error: string }> {
  const article = await prisma.helpArticle.findFirst({
    where: { slug, isPublished: true },
    select: { id: true },
  })
  if (!article) return { error: 'Article not found' }

  await prisma.helpArticle.update({
    where: { id: article.id },
    data: helpful
      ? { helpful: { increment: 1 } }
      : { notHelpful: { increment: 1 } },
  })

  return { success: true }
}
