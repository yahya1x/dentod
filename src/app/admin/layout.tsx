import { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { isFirstRun } from '@/lib/first-run'
import { AdminShell } from '@/components/admin/admin-shell'

const BARE_PATHS = ['/admin/login', '/admin/setup']

function isBareRoute(pathname: string): boolean {
  return BARE_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const headersList = await headers()
  // Injected by proxy middleware for all /admin routes
  const pathname = headersList.get('x-pathname') ?? ''

  const bare = isBareRoute(pathname)

  const [session, firstRun] = await Promise.all([auth(), isFirstRun()])

  // First-run: redirect everything except /admin/setup to setup
  if (firstRun && !pathname.startsWith('/admin/setup')) {
    redirect('/admin/setup')
  }

  // Not authenticated: redirect everything except bare routes to login
  if (!session?.user && !bare) {
    redirect('/admin/login')
  }

  // Bare routes (login, setup) — render without shell
  if (bare) {
    return <>{children}</>
  }

  return (
    <AdminShell
      user={{
        name: session!.user!.name ?? '',
        email: session!.user!.email ?? '',
      }}
    >
      {children}
    </AdminShell>
  )
}
