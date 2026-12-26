import 'server-only'
import path from 'path'

/**
 * Where help-center uploads (images/videos) are stored on disk.
 *
 * IMPORTANT (production): with `output: 'standalone'`, files written into the
 * app's `public/` folder at runtime are NOT served, and on container hosts they
 * are wiped on every redeploy. So uploads live OUTSIDE the build and are served
 * by the `/help-media/[file]` route handler instead.
 *
 * In production, set HELP_MEDIA_DIR to a path on a PERSISTENT volume, e.g.
 *   HELP_MEDIA_DIR=/data/help-media
 * and mount that volume in your container/host so files survive redeploys.
 */
export const HELP_MEDIA_DIR =
  process.env.HELP_MEDIA_DIR ?? path.join(process.cwd(), 'storage', 'help-media')

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  mp4: 'video/mp4',
  webm: 'video/webm',
  ogv: 'video/ogg',
  mov: 'video/quicktime',
}

export function contentTypeFor(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() ?? ''
  return CONTENT_TYPES[ext] ?? 'application/octet-stream'
}
