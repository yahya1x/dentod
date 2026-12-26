'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { unlink } from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/db'
import { slugify, htmlToExcerpt } from '@/lib/help-center'
import { HELP_MEDIA_DIR } from '@/lib/help-media'
import { COLOR_THEME_KEYS } from '@/components/help/help-theme'

type ActionResult = { success: true } | { error: string }

function revalidateHelp() {
  revalidatePath('/admin/help-center/categories')
  revalidatePath('/admin/help-center/articles')
  revalidatePath('/help')
}

// Pull every uploaded media file referenced inside article HTML, e.g.
// <img src="/help-media/123-abc.png"> or <video src="/help-media/...">.
function extractMediaFilenames(html: string): string[] {
  const files = new Set<string>()
  const re = /\/help-media\/([A-Za-z0-9._-]+)/g
  let match: RegExpExecArray | null
  while ((match = re.exec(html)) !== null) {
    files.add(path.basename(match[1]))
  }
  return [...files]
}

// Delete the given media files from public/help-media, but only the ones that
// no other article still references (the same upload could be reused elsewhere).
async function deleteUnreferencedMedia(filenames: string[], excludeArticleId?: string) {
  if (filenames.length === 0) return

  const others = await prisma.helpArticle.findMany({
    where: excludeArticleId ? { NOT: { id: excludeArticleId } } : undefined,
    select: { content: true },
  })
  const stillUsed = new Set<string>()
  for (const a of others) {
    for (const name of extractMediaFilenames(a.content)) stillUsed.add(name)
  }

  await Promise.all(
    filenames
      .filter((name) => !stillUsed.has(name))
      .map((name) =>
        unlink(path.join(HELP_MEDIA_DIR, name)).catch(() => {
          // File already gone or never written — nothing to clean up.
        }),
      ),
  )
}

// --- Categories ------------------------------------------------------------

const categorySchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().min(1, 'Description is required'),
  icon: z.string().trim().min(1).default('HelpCircle'),
  color: z.enum(COLOR_THEME_KEYS as [string, ...string[]]).default('indigo'),
  order: z.coerce.number().int().default(0),
  isActive: z.coerce.boolean().default(true),
})

function readCategoryForm(formData: FormData) {
  return categorySchema.safeParse({
    title: formData.get('title'),
    description: formData.get('description'),
    icon: formData.get('icon') || 'HelpCircle',
    color: formData.get('color') || 'indigo',
    order: formData.get('order') || 0,
    isActive: formData.get('isActive') === 'true',
  })
}

export async function createCategory(formData: FormData): Promise<ActionResult> {
  const parsed = readCategoryForm(formData)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { title, description, icon, color, order, isActive } = parsed.data
  const slug = slugify(title)
  if (!slug) return { error: 'Title must contain letters or numbers' }

  const existing = await prisma.helpCategory.findUnique({ where: { slug } })
  if (existing) return { error: 'A category with this title already exists' }

  await prisma.helpCategory.create({
    data: { title, description, slug, icon, color, order, isActive },
  })

  revalidateHelp()
  return { success: true }
}

export async function updateCategory(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = readCategoryForm(formData)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { title, description, icon, color, order, isActive } = parsed.data
  const slug = slugify(title)
  if (!slug) return { error: 'Title must contain letters or numbers' }

  const clash = await prisma.helpCategory.findFirst({
    where: { slug, NOT: { id } },
  })
  if (clash) return { error: 'A category with this title already exists' }

  await prisma.helpCategory.update({
    where: { id },
    data: { title, description, slug, icon, color, order, isActive },
  })

  revalidateHelp()
  return { success: true }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const count = await prisma.helpArticle.count({ where: { categoryId: id } })
  if (count > 0) {
    return {
      error: 'Move or delete its articles before deleting this category.',
    }
  }
  await prisma.helpCategory.delete({ where: { id } })
  revalidateHelp()
  return { success: true }
}

// --- Articles --------------------------------------------------------------

const articleSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  content: z.string().trim().min(1, 'Description is required'),
  categoryId: z.string().trim().min(1, 'Category is required'),
  order: z.coerce.number().int().default(0),
  isPublished: z.coerce.boolean().default(false),
  tags: z.array(z.string()).default([]),
})

function readArticleForm(formData: FormData) {
  const tags = String(formData.get('tags') ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)

  const parsed = articleSchema.safeParse({
    title: formData.get('title'),
    content: formData.get('content'),
    categoryId: formData.get('categoryId'),
    order: formData.get('order') || 0,
    isPublished: formData.get('isPublished') === 'true',
    tags,
  })

  // The rich editor emits HTML; ensure it has actual text content.
  if (parsed.success && !htmlToExcerpt(parsed.data.content)) {
    return {
      success: false as const,
      error: { issues: [{ message: 'Description is required' }] },
    }
  }
  return parsed
}

export async function createArticle(formData: FormData): Promise<ActionResult> {
  const parsed = readArticleForm(formData)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { title, content, categoryId, order, isPublished, tags } = parsed.data
  const description = htmlToExcerpt(content)
  const slug = slugify(title)
  if (!slug) return { error: 'Title must contain letters or numbers' }

  const category = await prisma.helpCategory.findUnique({
    where: { id: categoryId },
  })
  if (!category) return { error: 'Selected category no longer exists' }

  const existing = await prisma.helpArticle.findUnique({ where: { slug } })
  if (existing) return { error: 'An article with this title already exists' }

  await prisma.helpArticle.create({
    data: {
      title,
      slug,
      description,
      content,
      categoryId,
      order,
      isPublished,
      tags,
    },
  })

  revalidateHelp()
  return { success: true }
}

export async function updateArticle(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = readArticleForm(formData)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { title, content, categoryId, order, isPublished, tags } = parsed.data
  const description = htmlToExcerpt(content)
  const slug = slugify(title)
  if (!slug) return { error: 'Title must contain letters or numbers' }

  const category = await prisma.helpCategory.findUnique({
    where: { id: categoryId },
  })
  if (!category) return { error: 'Selected category no longer exists' }

  const clash = await prisma.helpArticle.findFirst({
    where: { slug, NOT: { id } },
  })
  if (clash) return { error: 'An article with this title already exists' }

  const previous = await prisma.helpArticle.findUnique({
    where: { id },
    select: { content: true },
  })

  await prisma.helpArticle.update({
    where: { id },
    data: {
      title,
      slug,
      description,
      content,
      categoryId,
      order,
      isPublished,
      tags,
    },
  })

  // Clean up media that was in the old content but no longer appears.
  if (previous) {
    const removed = extractMediaFilenames(previous.content).filter(
      (name) => !content.includes(name),
    )
    await deleteUnreferencedMedia(removed, id)
  }

  revalidateHelp()
  return { success: true }
}

export async function deleteArticle(id: string): Promise<ActionResult> {
  const article = await prisma.helpArticle.findUnique({
    where: { id },
    select: { content: true },
  })
  if (!article) return { error: 'Article no longer exists' }

  const media = extractMediaFilenames(article.content)

  await prisma.helpArticle.delete({ where: { id } })
  // Remove this article's images/videos from public/help-media (keeping any
  // file another article still references).
  await deleteUnreferencedMedia(media, id)

  revalidateHelp()
  return { success: true }
}
