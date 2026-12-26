import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'

// Simple TTL cache: subdomain -> { data, timestamp }
interface TenantCacheEntry {
  data: {
    id: string
    name: string
    primaryColor: string
    secondaryColor: string
    defaultMode: string
    logoUrl: string | null
    isMultiDoctor: boolean
    bookingFlow: string
    active: boolean
    modules: string[]
  } | null
  timestamp: number
}

const tenantCache = new Map<string, TenantCacheEntry>()
const CACHE_TTL_MS = 60 * 1000 // 60 seconds

export function invalidateTenantCache(subdomain?: string) {
  if (subdomain) {
    tenantCache.delete(subdomain)
  } else {
    tenantCache.clear()
  }
}

async function getTenant(subdomain: string) {
  const cached = tenantCache.get(subdomain)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data
  }

  const tenant = await prisma.tenant.findUnique({
    where: { subdomain },
    include: {
      package: {
        include: {
          modules: true,
        },
      },
    },
  })

  const data = tenant
    ? {
        id: tenant.id,
        name: tenant.name,
        primaryColor: tenant.primaryColor,
        secondaryColor: tenant.secondaryColor,
        defaultMode: tenant.defaultMode,
        logoUrl: tenant.logoUrl,
        isMultiDoctor: tenant.isMultiDoctor,
        bookingFlow: tenant.bookingFlow,
        active: tenant.active,
        modules: tenant.package.modules.map((m) => m.moduleKey),
      }
    : null

  tenantCache.set(subdomain, { data, timestamp: Date.now() })
  return data
}

export async function proxy(request: NextRequest) {
  const host = request.headers.get('host') ?? ''
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? 'lvh.me'
  const superAdminSubdomain = process.env.SUPERADMIN_SUBDOMAIN ?? 'app'

  // Extract subdomain — strip port first
  let subdomain: string | null = null
  const hostWithoutPort = host.split(':')[0]

  if (hostWithoutPort.includes('.')) {
    const parts = hostWithoutPort.split('.')
    const domainParts = rootDomain.split('.')
    const subParts = parts.slice(0, parts.length - domainParts.length)
    if (subParts.length > 0) {
      subdomain = subParts.join('.')
    }
  }

  const pathname = request.nextUrl.pathname

  // Uploaded help-center media is served by the root /help-media/[file] route
  // handler. Let it pass through untouched on every host so the admin subdomain
  // doesn't rewrite it to /admin/help-media and tenant hosts don't 404 it.
  if (pathname.startsWith('/help-media')) {
    return NextResponse.next()
  }

  // --- Super Admin ---
  const isSuperAdmin = subdomain === superAdminSubdomain

  if (isSuperAdmin) {
    // Pass through /api/auth paths (needed for NextAuth callbacks)
    if (pathname.startsWith('/api/auth')) {
      return NextResponse.next()
    }

    // Pass through paths already under /admin to avoid double-rewrite
    if (pathname.startsWith('/admin')) {
      const reqHeaders = new Headers(request.headers)
      reqHeaders.set('x-pathname', pathname)
      return NextResponse.next({ request: { headers: reqHeaders } })
    }

    // Rewrite everything else to /admin prefix
    const url = request.nextUrl.clone()
    url.pathname = `/admin${pathname}`
    const reqHeaders = new Headers(request.headers)
    reqHeaders.set('x-pathname', url.pathname)
    return NextResponse.rewrite(url, { request: { headers: reqHeaders } })
  }

  // --- Tenant subdomain ---
  if (subdomain) {
    // Redirect admin routes on tenant subdomains to tenant login
    if (pathname.startsWith('/admin')) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }

    // Tenant root → booking page
    if (pathname === '/') {
      const url = request.nextUrl.clone()
      url.pathname = '/booking'
      return NextResponse.redirect(url)
    }

    const tenant = await getTenant(subdomain)

    if (!tenant || !tenant.active) {
      return new NextResponse(null, { status: 404 })
    }

    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-tenant-id', tenant.id)
    requestHeaders.set('x-tenant-schema', `tenant_${subdomain.replace(/-/g, '_')}`)
    requestHeaders.set('x-tenant-name', tenant.name)
    requestHeaders.set('x-tenant-primary', tenant.primaryColor)
    requestHeaders.set('x-tenant-secondary', tenant.secondaryColor)
    requestHeaders.set('x-tenant-mode', tenant.defaultMode)
    requestHeaders.set('x-tenant-logo', tenant.logoUrl ?? '')
    requestHeaders.set('x-tenant-modules', tenant.modules.join(','))
    requestHeaders.set(
      'x-tenant-multi-doctor',
      String(tenant.isMultiDoctor),
    )
    requestHeaders.set('x-tenant-booking-flow', tenant.bookingFlow)

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    })
  }

  // --- No subdomain = root domain → marketing site ---
  const reqHeaders = new Headers(request.headers)
  reqHeaders.set('x-pathname', pathname)
  return NextResponse.next({ request: { headers: reqHeaders } })
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
