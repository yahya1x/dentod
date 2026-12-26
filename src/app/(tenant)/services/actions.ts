'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule, requireRole } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface ServiceRow {
  id: string
  name: string
  description: string | null
  duration_min: number
  price: number
  color: string | null
  is_active: boolean
  created_at: string
}

async function getAuthorizedTenant() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireRole(session.user.role, ['clinic_admin'])
  requireModule(tenant.modules, 'booking_portal')
  // schema already validated by getTenantHeaders (regex)
  return tenant
}

export async function getServices(): Promise<ServiceRow[]> {
  const tenant = await getAuthorizedTenant()
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<ServiceRow[]>(
    `SELECT id, name, description, duration_min, price::float8 AS price, color, is_active, created_at
     FROM "${schema}".services
     ORDER BY name`,
  )
  return rows
}

export async function createService(formData: FormData) {
  const tenant = await getAuthorizedTenant()
  const schema = tenant.schema

  const name = (formData.get('name') as string | null)?.trim() || ''
  const description = (formData.get('description') as string | null)?.trim() || null
  const durationMin = parseInt((formData.get('durationMin') as string) || '30', 10)
  const price = parseFloat((formData.get('price') as string) || '0')
  const color = (formData.get('color') as string | null)?.trim() || null
  const isActive = formData.get('isActive') !== 'false'

  if (!name) throw new Error('Service name is required')
  if (isNaN(durationMin) || durationMin < 5) throw new Error('Duration must be at least 5 minutes')
  if (isNaN(price) || price < 0) throw new Error('Price must be non-negative')

  await prisma.$executeRawUnsafe(
    `INSERT INTO "${schema}".services (name, description, duration_min, price, color, is_active)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    name,
    description,
    durationMin,
    price,
    color,
    isActive,
  )

  revalidatePath('/services')
}

export async function updateService(id: string, formData: FormData) {
  const tenant = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!id || typeof id !== 'string') throw new Error('Invalid service ID')

  const name = (formData.get('name') as string | null)?.trim() || ''
  const description = (formData.get('description') as string | null)?.trim() || null
  const durationMin = parseInt((formData.get('durationMin') as string) || '30', 10)
  const price = parseFloat((formData.get('price') as string) || '0')
  const color = (formData.get('color') as string | null)?.trim() || null
  const isActive = formData.get('isActive') !== 'false'

  if (!name) throw new Error('Service name is required')
  if (isNaN(durationMin) || durationMin < 5) throw new Error('Duration must be at least 5 minutes')
  if (isNaN(price) || price < 0) throw new Error('Price must be non-negative')

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".services
     SET name = $2, description = $3, duration_min = $4, price = $5, color = $6, is_active = $7
     WHERE id = $1`,
    id,
    name,
    description,
    durationMin,
    price,
    color,
    isActive,
  )

  revalidatePath('/services')
}

export async function deleteService(id: string) {
  const tenant = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!id || typeof id !== 'string') throw new Error('Invalid service ID')

  await prisma.$executeRawUnsafe(
    `DELETE FROM "${schema}".services WHERE id = $1`,
    id,
  )

  revalidatePath('/services')
}

export async function toggleServiceActive(id: string, isActive: boolean) {
  const tenant = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!id || typeof id !== 'string') throw new Error('Invalid service ID')

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".services SET is_active = $2 WHERE id = $1`,
    id,
    isActive,
  )

  revalidatePath('/services')
}
