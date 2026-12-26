'use client'

import { ReactNode, useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import {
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
import { useTenant } from '@/components/tenant/tenant-context'
import { getVisibleNav, type TenantNavItem } from '@/lib/tenant-nav'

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
  primaryColor,
  onClick,
}: {
  item: TenantNavItem
  isActive: boolean
  collapsed: boolean
  primaryColor: string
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
          ? 'bg-slate-50'
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
      )}
      style={isActive ? { color: primaryColor } : undefined}
    >
      {isActive && (
        <span
          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
          style={{ backgroundColor: primaryColor }}
        />
      )}
      <Icon
        className={cn('shrink-0 transition-colors', !isActive && 'text-slate-400 group-hover:text-slate-600')}
        style={isActive ? { color: primaryColor } : undefined}
        size={18}
        strokeWidth={1.8}
      />
      {!collapsed && <span>{item.label}</span>}
    </Link>
  )
}

function SidebarContent({
  navItems,
  pathname,
  collapsed,
  primaryColor,
  logoUrl,
  clinicName,
  user,
  onCollapse,
  onNavClick,
}: {
  navItems: TenantNavItem[]
  pathname: string
  collapsed: boolean
  primaryColor: string
  logoUrl: string
  clinicName: string
  user: { name: string; email: string }
  onCollapse?: () => void
  onNavClick?: () => void
}) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={cn('flex items-center h-16 shrink-0 border-b border-slate-100', collapsed ? 'justify-center px-2' : 'px-5')}>
        <div className="flex items-center gap-2">
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt={clinicName}
              width={32}
              height={32}
              className="rounded-lg object-cover shrink-0"
            />
          ) : (
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{ backgroundColor: primaryColor }}
            >
              <span className="text-white font-bold text-sm">{clinicName.charAt(0).toUpperCase()}</span>
            </div>
          )}
          {!collapsed && (
            <span className="text-lg font-semibold tracking-tight text-slate-900 truncate">
              {clinicName}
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
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <NavItem
                key={item.href}
                item={item}
                isActive={isActive}
                collapsed={collapsed}
                primaryColor={primaryColor}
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
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 ring-2 ring-white shadow-sm"
            style={{ background: `linear-gradient(135deg, ${primaryColor}99, ${primaryColor})` }}
          >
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
          onClick={async () => {
            await signOut({ redirect: false })
            window.location.href = '/login'
          }}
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

export function TenantShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const tenant = useTenant()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const { primaryColor, secondaryColor, logoUrl, name: clinicName, modules, user } = tenant
  const navItems = getVisibleNav(modules, user.role)

  // Persist collapse state
  useEffect(() => {
    const saved = localStorage.getItem('dentod-tenant-sidebar-collapsed')
    if (saved === 'true') setCollapsed(true)
  }, [])

  const toggleCollapse = () => {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('dentod-tenant-sidebar-collapsed', String(next))
  }

  const sidebarProps = {
    navItems,
    pathname,
    primaryColor,
    logoUrl,
    clinicName,
    user,
  }

  return (
    <div
      className="flex h-screen overflow-hidden bg-slate-50/80"
      style={{ '--tenant-primary': primaryColor, '--tenant-secondary': secondaryColor } as React.CSSProperties}
    >
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden md:flex flex-col shrink-0 bg-white border-r border-slate-200/60 transition-all duration-200 ease-in-out',
          collapsed ? 'w-[68px]' : 'w-[248px]'
        )}
        style={{ boxShadow: '1px 0 0 0 rgba(0,0,0,0.02), 4px 0 16px -2px rgba(0,0,0,0.03)' }}
      >
        <SidebarContent
          {...sidebarProps}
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
              {...sidebarProps}
              collapsed={false}
              onNavClick={() => setMobileOpen(false)}
            />
          </SheetContent>
        </Sheet>
        <div className="flex items-center gap-2">
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt={clinicName}
              width={28}
              height={28}
              className="rounded-md object-cover"
            />
          ) : (
            <div
              className="w-7 h-7 rounded-md flex items-center justify-center"
              style={{ backgroundColor: primaryColor }}
            >
              <span className="text-white font-bold text-xs">{clinicName.charAt(0).toUpperCase()}</span>
            </div>
          )}
          <span className="text-base font-semibold tracking-tight text-slate-900 truncate">
            {clinicName}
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
