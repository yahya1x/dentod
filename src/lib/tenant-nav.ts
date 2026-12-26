import { LayoutDashboard, Settings, CalendarDays, Users, Stethoscope, Clock, Receipt, BarChart3, UserCircle, type LucideIcon } from 'lucide-react'

export interface TenantNavItem {
  label: string
  href: string
  icon: LucideIcon
  moduleKey?: string
  roles?: string[]
}

export const TENANT_NAV_ITEMS: TenantNavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Appointments', href: '/appointments', icon: CalendarDays, moduleKey: 'booking_portal', roles: ['clinic_admin', 'doctor', 'receptionist'] },
  { label: 'Patients', href: '/patients', icon: Users, moduleKey: 'patient_portal', roles: ['clinic_admin', 'doctor', 'receptionist'] },
  { label: 'Services', href: '/services', icon: Stethoscope, moduleKey: 'booking_portal', roles: ['clinic_admin'] },
  { label: 'Working Hours', href: '/working-hours', icon: Clock, moduleKey: 'booking_portal', roles: ['clinic_admin'] },
  { label: 'Billing', href: '/billing', icon: Receipt, moduleKey: 'billing', roles: ['clinic_admin', 'billing_staff'] },
  { label: 'Reports', href: '/reports', icon: BarChart3, moduleKey: 'financial_reports', roles: ['clinic_admin', 'billing_staff'] },
  { label: 'Settings', href: '/settings', icon: Settings, roles: ['clinic_admin'] },
  { label: 'My Profile', href: '/profile', icon: UserCircle },
]

export function getVisibleNav(modules: string[], userRole: string): TenantNavItem[] {
  return TENANT_NAV_ITEMS.filter((item) => {
    if (item.moduleKey && !modules.includes(item.moduleKey)) return false
    if (item.roles && !item.roles.includes(userRole)) return false
    return true
  })
}
