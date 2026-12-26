'use server'

import { revalidatePath } from 'next/cache'
import { rm } from 'fs/promises'
import path from 'path'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface XrayRow {
  id: string
  patient_id: string
  appointment_id: string | null
  url: string
  type: string | null
  notes: string | null
  taken_at: string
}

export async function getXrays(patientId: string): Promise<XrayRow[]> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'xray_uploads')
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<XrayRow[]>(
    `SELECT
       id,
       patient_id,
       appointment_id,
       url,
       type,
       notes,
       taken_at::text
     FROM "${schema}".xrays
     WHERE patient_id = $1
     ORDER BY taken_at DESC`,
    patientId
  )

  return rows
}

export async function deleteXray(xrayId: string): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'xray_uploads')
  const schema = tenant.schema

  // Fetch the URL first so we can delete the file
  const rows = await prisma.$queryRawUnsafe<Array<{ url: string }>>(
    `SELECT url FROM "${schema}".xrays WHERE id = $1`,
    xrayId
  )

  if (rows.length > 0) {
    const url = rows[0].url
    // url is like /tenants/{subdomain}/xrays/{patientId}/{filename}
    if (url.startsWith('/tenants/')) {
      const filePath = path.join(process.cwd(), 'public', url)
      await rm(filePath, { force: true })
    }
  }

  await prisma.$executeRawUnsafe(
    `DELETE FROM "${schema}".xrays WHERE id = $1`,
    xrayId
  )

  revalidatePath('/patients')
}
