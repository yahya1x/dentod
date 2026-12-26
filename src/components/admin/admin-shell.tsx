'use client'

import { ReactNode, useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import {
  LayoutDashboard,
  Building2,
  Package,
  Puzzle,
  MessageSquare,
  LifeBuoy,
  Settings,
  Menu,
  LogOut,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet'

interface AdminShellProps {
  user: { name: string; email: string }
  children: ReactNode
}

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Tenants', href: '/admin/tenants', icon: Building2 },
  { label: 'Packages', href: '/admin/packages', icon: Package },
  { label: 'Modules', href: '/admin/modules', icon: Puzzle },
  { label: 'Contact', href: '/admin/contact', icon: MessageSquare },
  { label: 'Help Center', href: '/admin/help-center', icon: LifeBuoy },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
]

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
}

function NavItem({
  item,
  isActive,
  collapsed,
  onClick,
}: {
  item: (typeof NAV_ITEMS)[0]
  isActive: boolean
  collapsed: boolean
  onClick?: () => void
}) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      className={cn(
        'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-150',
        collapsed && 'justify-center px-0',
        isActive
          ? 'bg-indigo-50 text-indigo-700'
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
      )}
    >
      {isActive && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-indigo-600" />
      )}
      <Icon className={cn('shrink-0 transition-colors', isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600')} size={18} strokeWidth={1.8} />
      {!collapsed && <span>{item.label}</span>}
    </Link>
  )
}

function SidebarContent({
  user,
  pathname,
  collapsed,
  onCollapse,
  onNavClick,
}: {
  user: { name: string; email: string }
  pathname: string
  collapsed: boolean
  onCollapse?: () => void
  onNavClick?: () => void
}) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={cn('flex items-center h-16 shrink-0 border-b border-slate-100', collapsed ? 'justify-center px-2' : 'px-5')}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <span className="text-white font-bold text-sm">D</span>
          </div>
          {!collapsed && (
            <span className="text-lg font-semibold tracking-tight text-slate-900">
              Dento<span className="text-indigo-600">D</span>
            </span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-4">
        <div className={cn('flex flex-col gap-1', collapsed ? 'px-2' : 'px-3')}>
          <span className={cn('text-[10px] font-semibold uppercase tracking-wider text-slate-300 mb-2', collapsed ? 'text-center' : 'px-3')}>
            {collapsed ? '···' : 'Menu'}
          </span>
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <NavItem
                key={item.href}
                item={item}
                isActive={isActive}
                collapsed={collapsed}
                onClick={onNavClick}
              />
            )
          })}
        </div>
      </div>

      {/* Collapse toggle */}
      {onCollapse && (
        <div className={cn('px-3 py-2 border-t border-slate-100', collapsed && 'px-2')}>
          <button
            onClick={onCollapse}
            className={cn(
              'flex items-center gap-2 w-full rounded-lg px-3 py-2 text-[12px] text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors',
              collapsed && 'justify-center px-0'
            )}
          >
            {collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} /><span>Collapse</span></>}
          </button>
        </div>
      )}

      {/* User */}
      <div className={cn('border-t border-slate-100', collapsed ? 'px-2 py-3' : 'px-4 py-4')}>
        <div className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center shrink-0 ring-2 ring-white shadow-sm">
            <span className="text-white text-xs font-semibold">{getInitials(user.name) || '?'}</span>
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-sm font-medium text-slate-900 truncate">{user.name}</span>
              <span className="text-[11px] text-slate-400 truncate">{user.email}</span>
            </div>
          )}
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/admin/login' })}
          className={cn(
            'flex items-center gap-2 w-full rounded-lg px-2 py-1.5 mt-2 text-[12px] text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors',
            collapsed && 'justify-center'
          )}
        >
          <LogOut size={14} />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </div>
  )
}

export function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Persist collapse state
  useEffect(() => {
    const saved = localStorage.getItem('dentod-sidebar-collapsed')
    if (saved === 'true') setCollapsed(true)
  }, [])

  const toggleCollapse = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('dentod-sidebar-collapsed', String(next))
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50/80">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'flex max-md:hidden flex-col shrink-0 bg-white border-r border-slate-200/60 transition-all duration-200 ease-in-out',
          collapsed ? 'w-[68px]' : 'w-[248px]'
        )}
        style={{ boxShadow: '1px 0 0 0 rgba(0,0,0,0.02), 4px 0 16px -2px rgba(0,0,0,0.03)' }}
      >
        <SidebarContent
          user={user}
          pathname={pathname}
          collapsed={collapsed}
          onCollapse={toggleCollapse}
        />
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200/60 flex items-center gap-3 px-4 h-14">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger
            aria-label="Open navigation"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <Menu size={20} />
          </SheetTrigger>
          <SheetContent side="left" showCloseButton={false} className="w-[260px] p-0 border-r border-slate-200/60">
            <SidebarContent
              user={user}
              pathname={pathname}
              collapsed={false}
              onNavClick={() => setMobileOpen(false)}
            />
          </SheetContent>
        </Sheet>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center">
            <span className="text-white font-bold text-xs">D</span>
          </div>
          <span className="text-base font-semibold tracking-tight text-slate-900">
            Dento<span className="text-indigo-600">D</span>
          </span>
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="md:hidden h-14 shrink-0" />
        <div className="flex-1 p-5 md:p-8 max-w-[1200px] w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  )
}
