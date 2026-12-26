'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/db'
import { getTenantDDL } from '@/lib/tenant-ddl'
import { splitSQL } from '@/lib/sql-splitter'
import bcrypt from 'bcryptjs'
import fs from 'fs/promises'
import path from 'path'

const RESERVED_SUBDOMAINS = ['app', 'www', 'api', 'admin', 'mail', 'ftp']

const subdomainRegex = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/

export async function checkSubdomainAvailable(
  subdomain: string
): Promise<{ available: boolean; error?: string }> {
  const trimmed = subdomain.trim().toLowerCase()

  if (!trimmed) {
    return { available: false, error: 'Subdomain is required' }
  }

  if (trimmed.length < 3) {
    return { available: false, error: 'Must be at least 3 characters' }
  }

  if (trimmed.length > 63) {
    return { available: false, error: 'Must be 63 characters or less' }
  }

  if (!subdomainRegex.test(trimmed)) {
    return { available: false, error: 'Only lowercase letters, numbers, and hyphens allowed' }
  }

  if (RESERVED_SUBDOMAINS.includes(trimmed)) {
    return { available: false, error: 'This subdomain is reserved' }
  }

  const existing = await prisma.tenant.findUnique({
    where: { subdomain: trimmed },
  })

  if (existing) {
    return { available: false, error: 'Already taken' }
  }

  return { available: true }
}

const provisionSchema = z.object({
  name: z.string().min(1, 'Clinic name is required'),
  subdomain: z
    .string()
    .min(3)
    .max(63)
    .regex(/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/, 'Invalid subdomain format'),
  adminEmail: z.string().email('Invalid email'),
  adminPassword: z.string().min(8, 'Password must be at least 8 characters'),
  packageId: z.string().min(1, 'Package is required'),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#6366f1'),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#10b981'),
  defaultMode: z.enum(['light', 'dark']).default('light'),
})

export async function provisionTenant(
  formData: FormData
): Promise<{ success: true; tenantId: string } | { error: string }> {
  const raw = {
    name: formData.get('name') as string,
    subdomain: (formData.get('subdomain') as string)?.trim().toLowerCase(),
    adminEmail: formData.get('adminEmail') as string,
    adminPassword: formData.get('adminPassword') as string,
    packageId: formData.get('packageId') as string,
    primaryColor: (formData.get('primaryColor') as string) || '#6366f1',
    secondaryColor: (formData.get('secondaryColor') as string) || '#10b981',
    defaultMode: (formData.get('defaultMode') as string) || 'light',
  }

  const result = provisionSchema.safeParse(raw)
  if (!result.success) {
    const first = result.error.issues[0]
    return { error: first.message }
  }

  const data = result.data

  // Check subdomain availability
  const subCheck = await checkSubdomainAvailable(data.subdomain)
  if (!subCheck.available) {
    return { error: subCheck.error ?? 'Subdomain not available' }
  }

  // Validate schema name before any SQL interpolation
  const schemaName = `tenant_${data.subdomain.replace(/-/g, '_')}`
  if (!/^[a-z0-9_]+$/.test(schemaName)) {
    return { error: 'Invalid schema name derived from subdomain' }
  }

  let tenantId: string | null = null
  let logoSaved = false

  try {
    // 1. Create tenant record
    const tenant = await prisma.tenant.create({
      data: {
        name: data.name,
        subdomain: data.subdomain,
        packageId: data.packageId,
        primaryColor: data.primaryColor,
        secondaryColor: data.secondaryColor,
        defaultMode: data.defaultMode,
      },
    })
    tenantId = tenant.id

    // 2. Create schema
    await prisma.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`)

    // 3. Execute DDL
    const ddl = getTenantDDL(schemaName)
    const statements = splitSQL(ddl)
    for (const stmt of statements) {
      await prisma.$executeRawUnsafe(stmt)
    }

    // 4. Create clinic admin user with hashed password
    const passwordHash = await bcrypt.hash(data.adminPassword, 10)
    await prisma.$executeRawUnsafe(
      `INSERT INTO "${schemaName}".users (id, email, name, role, password_hash) VALUES (gen_random_uuid()::text, $1, $2, $3, $4)`,
      data.adminEmail,
      data.name,
      'clinic_admin',
      passwordHash
    )

    // 5. Seed default working hours (Mon–Sat, 09:00–18:00)
    await prisma.$executeRawUnsafe(
      `INSERT INTO "${schemaName}".working_hours (doctor_id, day_of_week, start_time, end_time, is_active)
       VALUES
         (NULL, 1, '09:00', '18:00', true),
         (NULL, 2, '09:00', '18:00', true),
         (NULL, 3, '09:00', '18:00', true),
         (NULL, 4, '09:00', '18:00', true),
         (NULL, 5, '09:00', '18:00', true),
         (NULL, 6, '09:00', '18:00', true)`
    )

    // 6. Save logo if provided
    const logoFile = formData.get('logo') as File | null
    if (logoFile && logoFile.size > 0) {
      const logoDir = path.join(process.cwd(), 'public', 'tenants', data.subdomain)
      await fs.mkdir(logoDir, { recursive: true })
      const buffer = Buffer.from(await logoFile.arrayBuffer())
      const logoPath = path.join(logoDir, 'logo.png')
      await fs.writeFile(logoPath, buffer)
      logoSaved = true

      // Update tenant with logo URL
      await prisma.tenant.update({
        where: { id: tenantId },
        data: { logoUrl: `/tenants/${data.subdomain}/logo.png` },
      })
    }

    revalidatePath('/admin/tenants')
    return { success: true, tenantId }
  } catch (err) {
    // Rollback: drop schema, delete tenant, remove logo dir
    try {
      await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`)
    } catch {
      // ignore cleanup errors
    }

    if (tenantId) {
      try {
        await prisma.tenant.delete({ where: { id: tenantId } })
      } catch {
        // ignore cleanup errors
      }
    }

    if (logoSaved) {
      try {
        const logoDir = path.join(process.cwd(), 'public', 'tenants', data.subdomain)
        await fs.rm(logoDir, { recursive: true, force: true })
      } catch {
        // ignore cleanup errors
      }
    }

    const message = err instanceof Error ? err.message : 'Failed to provision tenant'
    return { error: message }
  }
}

// ─── Update Tenant ────────────────────────────────────────────────────────────

const updateTenantSchema = z.object({
  name: z.string().min(1, 'Clinic name is required'),
  packageId: z.string().min(1, 'Package is required'),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid primary color'),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid secondary color'),
  defaultMode: z.enum(['light', 'dark']),
  isMultiDoctor: z.boolean(),
  bookingFlow: z.enum(['doctor_first', 'single_page']),
  reminderHoursBefore: z.number().int().min(1).max(168),
})

export async function updateTenant(
  id: string,
  formData: FormData
): Promise<{ success: true } | { error: string }> {
  const raw = {
    name: formData.get('name') as string,
    packageId: formData.get('packageId') as string,
    primaryColor: (formData.get('primaryColor') as string) || '#6366f1',
    secondaryColor: (formData.get('secondaryColor') as string) || '#10b981',
    defaultMode: (formData.get('defaultMode') as string) || 'light',
    isMultiDoctor: formData.get('isMultiDoctor') === 'true',
    bookingFlow: (formData.get('bookingFlow') as string) || 'doctor_first',
    reminderHoursBefore: parseInt(formData.get('reminderHoursBefore') as string, 10) || 48,
  }

  const result = updateTenantSchema.safeParse(raw)
  if (!result.success) {
    const first = result.error.issues[0]
    return { error: first.message }
  }

  const data = result.data

  try {
    const tenant = await prisma.tenant.findUnique({ where: { id } })
    if (!tenant) return { error: 'Tenant not found' }

    // Handle logo file
    let logoUrl = tenant.logoUrl
    const logoFile = formData.get('logo') as File | null
    if (logoFile && logoFile.size > 0) {
      const logoDir = path.join(process.cwd(), 'public', 'tenants', tenant.subdomain)
      await fs.mkdir(logoDir, { recursive: true })
      const buffer = Buffer.from(await logoFile.arrayBuffer())
      await fs.writeFile(path.join(logoDir, 'logo.png'), buffer)
      logoUrl = `/tenants/${tenant.subdomain}/logo.png`
    }

    // Remove logo if explicitly cleared
    const removeLogo = formData.get('removeLogo') === 'true'
    if (removeLogo) {
      logoUrl = null
    }

    await prisma.tenant.update({
      where: { id },
      data: {
        name: data.name,
        packageId: data.packageId,
        primaryColor: data.primaryColor,
        secondaryColor: data.secondaryColor,
        defaultMode: data.defaultMode,
        isMultiDoctor: data.isMultiDoctor,
        bookingFlow: data.bookingFlow,
        reminderHoursBefore: data.reminderHoursBefore,
        logoUrl,
      },
    })

    revalidatePath('/admin/tenants')
    revalidatePath(`/admin/tenants/${id}`)
    return { success: true }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update tenant'
    return { error: message }
  }
}

// ─── Toggle Tenant Status ─────────────────────────────────────────────────────

export async function toggleTenantStatus(
  id: string,
  active: boolean
): Promise<{ success: true } | { error: string }> {
  try {
    await prisma.tenant.update({
      where: { id },
      data: { active },
    })

    revalidatePath('/admin/tenants')
    revalidatePath(`/admin/tenants/${id}`)
    return { success: true }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update tenant status'
    return { error: message }
  }
}

// ─── Delete Tenant ────────────────────────────────────────────────────────────

export async function deleteTenant(
  id: string
): Promise<{ success: true } | { error: string }> {
  try {
    const tenant = await prisma.tenant.findUnique({ where: { id } })
    if (!tenant) return { error: 'Tenant not found' }

    const schemaName = `tenant_${tenant.subdomain.replace(/-/g, '_')}`

    // Validate schema name before any SQL
    if (!/^[a-z0-9_]+$/.test(schemaName)) {
      return { error: 'Invalid schema name' }
    }

    // Drop schema (CASCADE handles all tables)
    await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`)

    // Delete tenant record
    await prisma.tenant.delete({ where: { id } })

    // Remove logo directory
    try {
      const logoDir = path.join(process.cwd(), 'public', 'tenants', tenant.subdomain)
      await fs.rm(logoDir, { recursive: true, force: true })
    } catch {
      // ignore if dir doesn't exist
    }

    revalidatePath('/admin/tenants')
    return { success: true }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete tenant'
    return { error: message }
  }
}
