import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE = 5 * 1024 * 1024 // 5 MB

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const tenant = await getTenantHeaders()
  const schema = tenant.schema
  const userId = session.user.id

  const formData = await req.formData()
  const file = formData.get('file') as File | null

  if (!file || file.size === 0) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  if (!ALLOWED_TYPES.includes(file.type)) return NextResponse.json({ error: 'Only JPEG, PNG, or WebP allowed' }, { status: 400 })
  if (file.size > MAX_SIZE) return NextResponse.json({ error: 'File must be under 5 MB' }, { status: 400 })

  const subdomain = schema.replace(/^tenant_/, '').replace(/_/g, '-')
  const ext = file.type === 'image/webp' ? 'webp' : file.type === 'image/png' ? 'png' : 'jpg'
  const filename = `${userId}.${ext}`
  const dirPath = path.join(process.cwd(), 'public', 'tenants', subdomain, 'avatars')
  const filePath = path.join(dirPath, filename)
  const url = `/tenants/${subdomain}/avatars/${filename}`

  await mkdir(dirPath, { recursive: true })
  await writeFile(filePath, Buffer.from(await file.arrayBuffer()))

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".users SET avatar_url = $1, updated_at = now() WHERE id = $2`,
    url,
    userId,
  )

  return NextResponse.json({ url })
}
