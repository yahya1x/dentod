import type { NextRequest } from 'next/server'
import { createReadStream } from 'fs'
import { stat } from 'fs/promises'
import { Readable } from 'stream'
import path from 'path'
import { HELP_MEDIA_DIR, contentTypeFor } from '@/lib/help-media'

// Serve runtime-uploaded help-center media from the persistent storage dir.
// Range requests are honored so <video> can stream and seek.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params
  // basename() strips any path traversal (e.g. ../../etc/passwd).
  const name = path.basename(decodeURIComponent(file))
  const filePath = path.join(HELP_MEDIA_DIR, name)

  let stats
  try {
    stats = await stat(filePath)
  } catch {
    return new Response('Not found', { status: 404 })
  }
  if (!stats.isFile()) return new Response('Not found', { status: 404 })

  const size = stats.size
  const headers = new Headers({
    'Content-Type': contentTypeFor(name),
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=31536000, immutable',
  })

  const range = req.headers.get('range')
  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range)
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0
      const end = match[2] ? parseInt(match[2], 10) : size - 1
      if (start >= size || end >= size || start > end) {
        return new Response('Range Not Satisfiable', {
          status: 416,
          headers: { 'Content-Range': `bytes */${size}` },
        })
      }
      headers.set('Content-Range', `bytes ${start}-${end}/${size}`)
      headers.set('Content-Length', String(end - start + 1))
      const stream = Readable.toWeb(
        createReadStream(filePath, { start, end }),
      ) as ReadableStream<Uint8Array>
      return new Response(stream, { status: 206, headers })
    }
  }

  headers.set('Content-Length', String(size))
  const stream = Readable.toWeb(
    createReadStream(filePath),
  ) as ReadableStream<Uint8Array>
  return new Response(stream, { status: 200, headers })
}
