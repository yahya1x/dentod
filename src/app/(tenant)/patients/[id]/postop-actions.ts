'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface PostOpInstructionRow {
  id: string
  patient_id: string
  appointment_id: string | null
  template_id: string | null
  content: string
  sent_at: string | null
  created_at: string
  template_title: string | null
  appointment_date: string | null
}

export interface PostOpTemplateLite {
  id: string
  title: string
  content: string
  is_default: boolean
}

export async function getPostOpInstructions(patientId: string): Promise<PostOpInstructionRow[]> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'post_op')
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<PostOpInstructionRow[]>(
    `SELECT
       i.id,
       i.patient_id,
       i.appointment_id,
       i.template_id,
       i.content,
       i.sent_at::text,
       i.created_at::text,
       t.title AS template_title,
       a.starts_at::text AS appointment_date
     FROM "${schema}".post_op_instructions i
     LEFT JOIN "${schema}".post_op_templates t ON t.id = i.template_id
     LEFT JOIN "${schema}".appointments a ON a.id = i.appointment_id
     WHERE i.patient_id = $1
     ORDER BY i.created_at DESC`,
    patientId
  )

  return rows
}

export async function createPostOpInstruction(
  patientId: string,
  appointmentId: string | null,
  templateId: string | null,
  content: string
): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'post_op')
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `INSERT INTO "${schema}".post_op_instructions (patient_id, appointment_id, template_id, content)
     VALUES ($1, $2, $3, $4)`,
    patientId,
    appointmentId || null,
    templateId || null,
    content
  )

  revalidatePath('/patients')
}

export async function deletePostOpInstruction(id: string): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'post_op')
  const schema = tenant.schema

  await prisma.$executeRawUnsafe(
    `DELETE FROM "${schema}".post_op_instructions WHERE id = $1`,
    id
  )

  revalidatePath('/patients')
}

export async function getPostOpTemplatesForSelect(): Promise<PostOpTemplateLite[]> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'post_op')
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<PostOpTemplateLite[]>(
    `SELECT id, title, content, is_default
     FROM "${schema}".post_op_templates
     ORDER BY is_default DESC, title ASC`
  )

  return rows.map((r) => ({ ...r, is_default: Boolean(r.is_default) }))
}
