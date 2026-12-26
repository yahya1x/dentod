'use server'

import { revalidatePath } from 'next/cache'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireRole } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'
import { invalidateTenantCache } from '@/proxy'

async function getSessionAndTenant() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireRole(session.user.role, ['clinic_admin'])
  return { session, tenant }
}

function getSubdomain(schema: string) {
  return schema.replace('tenant_', '').replace(/_/g, '-')
}

export async function updateGeneralSettings(formData: FormData) {
  const { tenant } = await getSessionAndTenant()

  const name = (formData.get('name') as string | null)?.trim() || ''
  const primaryColor = (formData.get('primaryColor') as string | null)?.trim() || '#6366f1'
  const secondaryColor = (formData.get('secondaryColor') as string | null)?.trim() || '#10b981'
  const defaultMode = (formData.get('defaultMode') as string | null) === 'dark' ? 'dark' : 'light'

  if (!name) throw new Error('Clinic name is required')

  await prisma.tenant.update({
    where: { id: tenant.tenantId },
    data: {
      name,
      primaryColor,
      secondaryColor,
      defaultMode,
    },
  })

  invalidateTenantCache(getSubdomain(tenant.schema))
  revalidatePath('/settings')
}

export async function updateSchedulingSettings(formData: FormData) {
  const { tenant } = await getSessionAndTenant()

  const isMultiDoctor = formData.get('isMultiDoctor') === 'true'
  const bookingFlow = (formData.get('bookingFlow') as string | null) === 'single_page'
    ? 'single_page'
    : 'doctor_first'
  const reminderHoursBefore = parseInt((formData.get('reminderHoursBefore') as string) || '48', 10)

  await prisma.tenant.update({
    where: { id: tenant.tenantId },
    data: {
      isMultiDoctor,
      bookingFlow,
      reminderHoursBefore: isNaN(reminderHoursBefore) ? 48 : reminderHoursBefore,
    },
  })

  invalidateTenantCache(getSubdomain(tenant.schema))
  revalidatePath('/settings')
}

export async function uploadLogo(formData: FormData) {
  const { tenant } = await getSessionAndTenant()

  const file = formData.get('logo') as File | null
  if (!file || file.size === 0) throw new Error('No file provided')

  // Derive subdomain from schema (tenant_xxx -> xxx)
  const subdomain = tenant.schema.replace('tenant_', '').replace(/_/g, '-')
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
  const filename = `logo.${ext}`

  // Save to /public/tenants/{subdomain}/
  const dir = join(process.cwd(), 'public', 'tenants', subdomain)
  await mkdir(dir, { recursive: true })
  const filePath = join(dir, filename)
  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(filePath, buffer)

  // Store URL path in DB (not base64)
  const logoUrl = `/tenants/${subdomain}/${filename}`
  await prisma.tenant.update({
    where: { id: tenant.tenantId },
    data: { logoUrl },
  })

  invalidateTenantCache(subdomain)
  revalidatePath('/settings')
}
