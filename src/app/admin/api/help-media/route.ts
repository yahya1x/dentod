import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { auth } from '@/lib/auth'
import { HELP_MEDIA_DIR } from '@/lib/help-media'

const MAX_SIZE = 150 * 1024 * 1024 // 150 MB (covers longer videos)

const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/ogg': 'ogv',
  'video/quicktime': 'mov',
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const formData = await req.formData()
  const file = formData.get('file') as File | null

  if (!file || file.size === 0) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  const isImage = file.type.startsWith('image/')
  const isVideo = file.type.startsWith('video/')
  if (!isImage && !isVideo) {
    return NextResponse.json(
      { error: 'Only image or video files are allowed' },
      { status: 400 },
    )
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json(
      { error: 'File must be under 150 MB' },
      { status: 400 },
    )
  }

  const ext = EXT_BY_TYPE[file.type] ?? (isVideo ? 'mp4' : 'bin')
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const filePath = path.join(HELP_MEDIA_DIR, filename)
  const url = `/help-media/${filename}`

  await mkdir(HELP_MEDIA_DIR, { recursive: true })
  await writeFile(filePath, Buffer.from(await file.arrayBuffer()))

  return NextResponse.json({ url, kind: isVideo ? 'video' : 'image' })
}
