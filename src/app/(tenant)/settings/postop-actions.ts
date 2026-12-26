'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule, requireRole } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface PostOpTemplateRow {
  id: string
  title: string
  content: string
  service_id: string | null
  is_default: boolean
  service_name: string | null
  created_at: string
}

export async function getPostOpTemplates(): Promise<PostOpTemplateRow[]> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'post_op')
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<PostOpTemplateRow[]>(
    `SELECT
       t.id,
       t.title,
       t.content,
       t.service_id,
       t.is_default,
       s.name AS service_name,
       t.created_at::text
     FROM "${schema}".post_op_templates t
     LEFT JOIN "${schema}".services s ON s.id = t.service_id
     ORDER BY t.is_default DESC, t.title ASC`
  )

  return rows.map((r) => ({
    ...r,
    is_default: Boolean(r.is_default),
  }))
}

export async function createPostOpTemplate(
  title: string,
  content: string,
  serviceId: string | null,
  isDefault: boolean
): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'post_op')
  requireRole(session.user.role, ['clinic_admin'])
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `INSERT INTO "${schema}".post_op_templates (title, content, service_id, is_default)
     VALUES ($1, $2, $3, $4)`,
    title,
    content,
    serviceId || null,
    isDefault
  )

  revalidatePath('/settings')
}

export async function updatePostOpTemplate(
  id: string,
  title: string,
  content: string,
  serviceId: string | null,
  isDefault: boolean
): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'post_op')
  requireRole(session.user.role, ['clinic_admin'])
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".post_op_templates
     SET title = $2, content = $3, service_id = $4, is_default = $5, updated_at = now()
     WHERE id = $1`,
    id,
    title,
    content,
    serviceId || null,
    isDefault
  )

  revalidatePath('/settings')
}

export async function deletePostOpTemplate(id: string): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'post_op')
  requireRole(session.user.role, ['clinic_admin'])
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `DELETE FROM "${schema}".post_op_templates WHERE id = $1`,
    id
  )

  revalidatePath('/settings')
}
