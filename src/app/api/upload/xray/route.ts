import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'xray_uploads')
  const schema = tenant.schema

  const formData = await req.formData()
  const file = formData.get('file') as File
  const patientId = formData.get('patientId') as string
  const type = formData.get('type') as string | null
  const notes = formData.get('notes') as string | null
  const appointmentId = formData.get('appointmentId') as string | null

  if (!file || !patientId) {
    return NextResponse.json({ error: 'File and patient ID required' }, { status: 400 })
  }

  // Derive subdomain from schema name
  const subdomain = schema.replace(/^tenant_/, '').replace(/_/g, '-')
  const timestamp = Date.now()
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const filename = `${timestamp}-${safeName}`
  const dirPath = path.join(process.cwd(), 'public', 'tenants', subdomain, 'xrays', patientId)
  const filePath = path.join(dirPath, filename)
  const url = `/tenants/${subdomain}/xrays/${patientId}/${filename}`

  await mkdir(dirPath, { recursive: true })
  const bytes = await file.arrayBuffer()
  await writeFile(filePath, Buffer.from(bytes))

  await prisma.$executeRawUnsafe(
    `INSERT INTO "${schema}".xrays (patient_id, appointment_id, url, type, notes)
     VALUES ($1, $2, $3, $4, $5)`,
    patientId,
    appointmentId || null,
    url,
    type || null,
    notes || null
  )

  return NextResponse.json({ url })
}
