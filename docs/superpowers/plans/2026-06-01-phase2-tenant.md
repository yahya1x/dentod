# Phase 2 — Tenant Staff Experience Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Transform the placeholder tenant dashboard into a fully functional dental practice management system with collapsible sidebar, real dashboard, services/working hours management, appointment scheduling with availability engine, patient records, clinical notes, and a public booking portal.

**Architecture:** Server components for data-fetching pages, client components for interactive UI. All tenant data access via `prisma.$queryRawUnsafe()` with schema from `x-tenant-schema` header (schema validated with regex, user data parameterized). Module gating via `x-tenant-modules` header on both server and client. Tenant branding applied through CSS custom properties from proxy-injected headers.

**Tech Stack:** Next.js 16 (App Router, `proxy.ts`), Prisma 7 (`@prisma/adapter-pg`, raw SQL for tenant queries), NextAuth (credentials), Tailwind v4 (CSS-only, no config file), shadcn/ui components, Lucide icons, sonner toasts, Outfit font.

---

## Existing Components (reuse these, do NOT recreate)

| Component | Path | Purpose |
|---|---|---|
| `StatCard` | `src/components/stat-card.tsx` | Stats row card with icon, value, trend |
| `PageHeader` | `src/components/page-header.tsx` | Page title + description + action button |
| `DataTable` | `src/components/data-table.tsx` | Searchable data table with loading/empty states |
| `EmptyState` | `src/components/empty-state.tsx` | Empty state with icon, title, description, action |
| `ConfirmDialog` | `src/components/confirm-dialog.tsx` | Confirm/destructive action dialog |
| `ColorPicker` | `src/components/color-picker.tsx` | Hex color picker with swatch |
| `LogoUpload` | `src/components/logo-upload.tsx` | Drag-drop image upload |
| `AdminShell` | `src/components/admin/admin-shell.tsx` | Reference pattern for tenant shell |
| All shadcn/ui | `src/components/ui/*.tsx` | button, input, label, select, switch, checkbox, radio-group, textarea, card, table, tabs, badge, skeleton, avatar, separator, scroll-area, dialog, alert-dialog, dropdown-menu, tooltip, sheet, sonner, sidebar |

## Existing Auth & Data Patterns (MUST follow)

- **Session check:** `const session = await auth(); if (!session?.user) redirect('/login')`
- **Tenant headers:** `const h = await headers(); const schema = h.get('x-tenant-schema')`
- **Schema validation:** `if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) throw new Error('Invalid tenant')`
- **Raw SQL:** `prisma.$queryRawUnsafe<T[]>(\`SELECT ... FROM "${schema}".table_name WHERE col = $1\`, param)`
- **Module check:** `const modules = h.get('x-tenant-modules')?.split(',') ?? []; if (!modules.includes('key')) throw new Error('Feature not available')`
- **Tenant schema name:** `tenant_${subdomain.replace(/-/g, '_')}` (NOT `tenant_${id}`)
- **Prisma import:** `import { prisma } from '@/lib/db'`
- **User roles:** `clinic_admin`, `doctor`, `receptionist`, `billing_staff` (from `session.user.role`)
- **Sign out (server action):** `await signOut({ redirectTo: '/login' })` imported from `@/lib/auth`
- **Sign out (client):** `signOut({ callbackUrl: '/login' })` imported from `next-auth/react`
- **Toast:** `import { toast } from 'sonner'` then `toast.success(...)` / `toast.error(...)`

## Key DB Schema Notes (from `src/lib/tenant-ddl.ts`)

- **appointments** table has `starts_at` and `ends_at` (TIMESTAMPTZ), `status` defaults to `'scheduled'`
- **patients** table has `full_name` (not `name`), `medical_history` and `emergency_contact` are TEXT (not JSON)
- **clinical_notes** has NO `patient_id` column. Linked to patient via `appointment_id` only. Has SOAP fields: `subjective`, `objective`, `assessment`, `plan`
- **working_hours** has `doctor_id` (NULL = clinic default), `day_of_week` (0-6), `start_time`/`end_time` (TIME), `is_active`
- **services** has `duration_min`, `price` (NUMERIC), `color`, `is_active`
- **users** table roles stored in `role` column. Has `is_active` (not `active`)

---

## Task 1: Tenant Context Provider & Helper Utilities

### 1.1 Create `src/lib/tenant-helpers.ts`

Server-side helper to read and validate tenant headers. Returns a typed object.

```ts
import { headers } from 'next/headers'

export interface TenantHeaders {
  tenantId: string
  schema: string
  name: string
  primaryColor: string
  secondaryColor: string
  mode: string
  logoUrl: string
  modules: string[]
  isMultiDoctor: boolean
  bookingFlow: 'doctor_first' | 'single_page'
}

export async function getTenantHeaders(): Promise<TenantHeaders> {
  const h = await headers()
  const schema = h.get('x-tenant-schema') ?? ''
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) {
    throw new Error('Invalid tenant schema')
  }

  return {
    tenantId: h.get('x-tenant-id') ?? '',
    schema,
    name: h.get('x-tenant-name') ?? 'Clinic',
    primaryColor: h.get('x-tenant-primary') ?? '#6366f1',
    secondaryColor: h.get('x-tenant-secondary') ?? '#818cf8',
    mode: h.get('x-tenant-mode') ?? 'light',
    logoUrl: h.get('x-tenant-logo') ?? '',
    modules: h.get('x-tenant-modules')?.split(',').filter(Boolean) ?? [],
    isMultiDoctor: h.get('x-tenant-multi-doctor') === 'true',
    bookingFlow: (h.get('x-tenant-booking-flow') as 'doctor_first' | 'single_page') ?? 'doctor_first',
  }
}

export function requireModule(modules: string[], key: string): void {
  if (!modules.includes(key)) {
    throw new Error(`Module "${key}" is not enabled for this clinic`)
  }
}

export function requireRole(userRole: string, allowed: string[]): void {
  if (!allowed.includes(userRole)) {
    throw new Error('You do not have permission to access this resource')
  }
}
```

### 1.2 Create `src/components/tenant/tenant-context.tsx`

Client-side React context providing tenant branding + modules to all child components.

```tsx
'use client'

import { createContext, useContext, type ReactNode } from 'react'

export interface TenantContextValue {
  name: string
  primaryColor: string
  secondaryColor: string
  logoUrl: string
  modules: string[]
  isMultiDoctor: boolean
  bookingFlow: 'doctor_first' | 'single_page'
  user: {
    id: string
    name: string
    email: string
    role: string
  }
}

const TenantContext = createContext<TenantContextValue | null>(null)

export function TenantProvider({
  value,
  children,
}: {
  value: TenantContextValue
  children: ReactNode
}) {
  return (
    <TenantContext.Provider value={value}>
      {children}
    </TenantContext.Provider>
  )
}

export function useTenant(): TenantContextValue {
  const ctx = useContext(TenantContext)
  if (!ctx) throw new Error('useTenant must be used within TenantProvider')
  return ctx
}
```

### 1.3 Create `src/lib/tenant-nav.ts`

Navigation configuration with module gating and role filtering.

```ts
import {
  LayoutDashboard,
  Settings,
  CalendarDays,
  Users,
  Stethoscope,
  Clock,
  Receipt,
  type LucideIcon,
} from 'lucide-react'

export interface TenantNavItem {
  label: string
  href: string
  icon: LucideIcon
  moduleKey?: string          // if set, only show when this module is enabled
  roles?: string[]            // if set, only show for these roles
}

export const TENANT_NAV_ITEMS: TenantNavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Appointments',
    href: '/appointments',
    icon: CalendarDays,
    moduleKey: 'booking_portal',
    roles: ['clinic_admin', 'doctor', 'receptionist'],
  },
  {
    label: 'Patients',
    href: '/patients',
    icon: Users,
    moduleKey: 'patient_portal',
    roles: ['clinic_admin', 'doctor', 'receptionist'],
  },
  {
    label: 'Services',
    href: '/services',
    icon: Stethoscope,
    moduleKey: 'booking_portal',
    roles: ['clinic_admin'],
  },
  {
    label: 'Working Hours',
    href: '/working-hours',
    icon: Clock,
    moduleKey: 'booking_portal',
    roles: ['clinic_admin'],
  },
  {
    label: 'Billing',
    href: '/billing',
    icon: Receipt,
    moduleKey: 'billing',
    roles: ['clinic_admin', 'billing_staff'],
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: Settings,
    roles: ['clinic_admin'],
  },
]

export function getVisibleNav(modules: string[], userRole: string): TenantNavItem[] {
  return TENANT_NAV_ITEMS.filter((item) => {
    if (item.moduleKey && !modules.includes(item.moduleKey)) return false
    if (item.roles && !item.roles.includes(userRole)) return false
    return true
  })
}
```

---

## Task 2: Tenant Layout Shell

### 2.1 Create `src/components/tenant/tenant-shell.tsx`

Collapsible sidebar matching `admin-shell.tsx` pattern but with tenant branding. Uses `TenantContext` for modules/colors. Primary color applied as CSS variable for active states.

**Key differences from admin shell:**
- Logo area shows clinic logo (from context `logoUrl`) or first-letter avatar using `primaryColor`
- Nav items filtered by `getVisibleNav(modules, user.role)`
- Active nav accent uses `primaryColor` instead of hardcoded indigo
- User avatar uses `primaryColor` gradient
- Collapse state persisted under `dentod-tenant-sidebar-collapsed` key
- Sign out redirects to `/login` (not `/admin/login`)
- Sidebar brand text shows clinic name (not "DentoD")

**Structural pattern:**
```
<div className="flex h-screen overflow-hidden bg-slate-50/80">
  {/* Desktop sidebar: 248px expanded / 68px collapsed */}
  <aside ...>
    <SidebarContent ... />   {/* Logo, Nav, Collapse toggle, User section */}
  </aside>

  {/* Mobile: Sheet overlay from left */}
  <div className="md:hidden fixed ...">
    <Sheet><SheetContent><SidebarContent /></SheetContent></Sheet>
  </div>

  {/* Main content area */}
  <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
    <div className="flex-1 p-5 md:p-8 max-w-[1200px] w-full mx-auto">
      {children}
    </div>
  </main>
</div>
```

**Full file.** Approximately 250 lines following the exact admin-shell structure. NavItem component uses `style={{ color: primaryColor }}` for active state instead of `text-indigo-700`. Active indicator bar uses `style={{ backgroundColor: primaryColor }}`.

### 2.2 Create tenant layout at `src/app/(tenant)/layout.tsx`

This is a route group layout. All tenant pages (dashboard, settings, services, etc.) live inside `(tenant)`.

**Move existing files:**
- `src/app/dashboard/page.tsx` -> `src/app/(tenant)/dashboard/page.tsx`
- `src/app/login/page.tsx` stays at `src/app/login/page.tsx` (outside the group, no shell)
- `src/app/login/login-form.tsx` stays at `src/app/login/login-form.tsx`
- `src/app/page.tsx` stays at `src/app/page.tsx` (root redirect logic)

**Layout logic:**
```tsx
import { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { TenantProvider } from '@/components/tenant/tenant-context'
import { TenantShell } from '@/components/tenant/tenant-shell'

export default async function TenantLayout({ children }: { children: ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const tenant = await getTenantHeaders()

  const contextValue = {
    name: tenant.name,
    primaryColor: tenant.primaryColor,
    secondaryColor: tenant.secondaryColor,
    logoUrl: tenant.logoUrl,
    modules: tenant.modules,
    isMultiDoctor: tenant.isMultiDoctor,
    bookingFlow: tenant.bookingFlow,
    user: {
      id: session.user.id,
      name: session.user.name ?? '',
      email: session.user.email ?? '',
      role: session.user.role,
    },
  }

  return (
    <TenantProvider value={contextValue}>
      <TenantShell>
        {children}
      </TenantShell>
    </TenantProvider>
  )
}
```

**CSS custom property injection:** The TenantShell or TenantProvider should inject a `<style>` tag or use `style` prop on the root div:
```tsx
style={{
  '--tenant-primary': primaryColor,
  '--tenant-secondary': secondaryColor,
} as React.CSSProperties}
```

### 2.3 Update `src/app/page.tsx`

Add handling for public booking portal. When tenant headers present, no session, and `booking_portal` module enabled, redirect to `/booking` instead of `/login`. If `booking_portal` not enabled, redirect to `/login`.

```tsx
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'

export default async function RootPage() {
  const h = await headers()
  const tenantName = h.get('x-tenant-name')

  if (tenantName) {
    const session = await auth()
    if (session?.user) {
      redirect('/dashboard')
    }
    // Check if booking portal is enabled for unauthenticated visitors
    const modules = h.get('x-tenant-modules')?.split(',') ?? []
    if (modules.includes('booking_portal')) {
      redirect('/booking')
    }
    redirect('/login')
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50">
      <p className="text-slate-400 text-sm">DentoD Platform</p>
    </div>
  )
}
```

---

## Task 3: Availability Engine

### 3.1 Create `src/components/scheduling/availability-engine.ts`

Pure function, zero DB dependencies. Takes working hours + existing appointments + date and returns available time slots.

```ts
export interface WorkingHourSlot {
  dayOfWeek: number       // 0=Sunday, 1=Monday, ...
  startTime: string       // "09:00"
  endTime: string         // "17:00"
  isActive: boolean
}

export interface ExistingAppointment {
  startsAt: Date
  endsAt: Date
}

export interface TimeSlot {
  start: string           // "09:00"
  end: string             // "09:30"
  available: boolean
}

/**
 * Generate available slots for a given date.
 * @param workingHours - working hours for the relevant doctor (or clinic default)
 * @param appointments - existing appointments on this date for this doctor
 * @param date - the date to check (YYYY-MM-DD string)
 * @param durationMin - service duration in minutes (default 30)
 * @param slotIntervalMin - slot interval in minutes (default 30)
 * @returns array of TimeSlot objects
 */
export function getAvailableSlots(
  workingHours: WorkingHourSlot[],
  appointments: ExistingAppointment[],
  date: string,
  durationMin: number = 30,
  slotIntervalMin: number = 30,
): TimeSlot[] {
  // 1. Get the day of week for `date`
  const dateObj = new Date(date + 'T00:00:00')
  const dow = dateObj.getDay()

  // 2. Find active working hours for this day
  const todayHours = workingHours.filter(
    (wh) => wh.dayOfWeek === dow && wh.isActive
  )
  if (todayHours.length === 0) return []

  // 3. For each working hour range, generate slots at `slotIntervalMin` intervals
  const slots: TimeSlot[] = []

  for (const wh of todayHours) {
    const [startH, startM] = wh.startTime.split(':').map(Number)
    const [endH, endM] = wh.endTime.split(':').map(Number)
    const startMinutes = startH * 60 + startM
    const endMinutes = endH * 60 + endM

    for (let m = startMinutes; m + durationMin <= endMinutes; m += slotIntervalMin) {
      const slotStart = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
      const slotEndMin = m + durationMin
      const slotEnd = `${String(Math.floor(slotEndMin / 60)).padStart(2, '0')}:${String(slotEndMin % 60).padStart(2, '0')}`

      // 4. Check overlap with existing appointments
      const slotStartDate = new Date(`${date}T${slotStart}:00`)
      const slotEndDate = new Date(`${date}T${slotEnd}:00`)

      const hasConflict = appointments.some((appt) => {
        return appt.startsAt < slotEndDate && appt.endsAt > slotStartDate
      })

      slots.push({
        start: slotStart,
        end: slotEnd,
        available: !hasConflict,
      })
    }
  }

  return slots
}
```

This is a pure, testable function. Server actions call it after fetching working hours + appointments from the DB.

---

## Task 4: Clinic Settings

### 4.1 Create `src/app/(tenant)/settings/actions.ts`

Server actions for updating clinic settings. `'use server'` directive.

**Actions:**
- `updateGeneralSettings(formData: FormData)` - updates tenant record in public schema (name, primaryColor, secondaryColor, defaultMode). Uses `prisma.tenant.update()` on the public schema. Invalidates proxy cache by updating `updatedAt`.
- `updateSchedulingSettings(formData: FormData)` - updates tenant record fields: `isMultiDoctor`, `bookingFlow`, (reminder hours stored in a tenant setting or the tenant record if column exists). Module-gated checks.
- `uploadLogo(formData: FormData)` - handles logo file upload. For now, convert to base64 data URL and store in `logoUrl`. (Real S3 upload is out of scope for Phase 2.)

Each action:
1. Calls `await auth()` to verify session
2. Calls `getTenantHeaders()` to get tenant ID
3. Validates role is `clinic_admin`
4. Updates via `prisma.tenant.update({ where: { id: tenantId }, data: { ... } })`
5. Calls `revalidatePath('/settings')`

### 4.2 Create `src/app/(tenant)/settings/settings-client.tsx`

Client component with two tabs (using shadcn Tabs):

**Tab: General**
- Clinic name (Input)
- Logo (LogoUpload component)
- Primary color (ColorPicker component)
- Secondary color (ColorPicker component)
- Default mode (Select: Light / Dark)
- Save button

**Tab: Scheduling**
- Multi-doctor toggle (Switch) - only shown if `multi_doctor` module enabled (check via `useTenant().modules`)
- Booking flow (RadioGroup: "Doctor First" / "Single Page") - only shown if `booking_portal` module enabled
- Save button

Uses `useActionState` or `useTransition` for form submission. Shows `toast.success` on save.

### 4.3 Create `src/app/(tenant)/settings/page.tsx`

Server component. Checks role is `clinic_admin`, fetches current tenant settings from public schema, passes to client component.

```tsx
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'
import { PageHeader } from '@/components/page-header'
import { SettingsClient } from './settings-client'

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role !== 'clinic_admin') redirect('/dashboard')

  const tenant = await getTenantHeaders()
  const tenantRecord = await prisma.tenant.findUnique({
    where: { id: tenant.tenantId },
  })
  if (!tenantRecord) redirect('/dashboard')

  return (
    <>
      <PageHeader title="Settings" description="Manage your clinic preferences" />
      <SettingsClient tenant={tenantRecord} modules={tenant.modules} />
    </>
  )
}
```

---

## Task 5: Services CRUD

### 5.1 Create `src/app/(tenant)/services/actions.ts`

Server actions for services management. All use raw SQL with tenant schema.

**Actions:**
- `getServices()` - `SELECT id, name, description, duration_min, price, color, is_active, created_at FROM "{schema}".services ORDER BY name`
- `createService(formData: FormData)` - INSERT with parameterized values ($1-$5 for name, duration_min, price, color, is_active)
- `updateService(id: string, formData: FormData)` - UPDATE with SET and WHERE id = $1
- `deleteService(id: string)` - DELETE FROM services WHERE id = $1
- `toggleServiceActive(id: string, isActive: boolean)` - UPDATE is_active

All actions:
1. Validate session + role (`clinic_admin`)
2. Validate schema with regex
3. Module gate: `requireModule(modules, 'booking_portal')`
4. Use parameterized queries

### 5.2 Create `src/app/(tenant)/services/service-dialog.tsx`

Client component. Dialog form for add/edit service.

Fields:
- Name (Input, required)
- Description (Textarea, optional)
- Duration (Input type="number", min=5, step=5, required) with "minutes" label
- Price (Input type="number", min=0, step=0.01, required)
- Color (ColorPicker)
- Active (Switch, default true)

Props: `{ open, onOpenChange, service?: ServiceRow, onSave: (formData) => Promise<void> }`

### 5.3 Create `src/app/(tenant)/services/services-client.tsx`

Client component wrapping the DataTable.

Columns: Name (with color dot), Duration ("30 min"), Price (formatted with currency), Active (Badge green/gray), Actions (Edit button, Delete button with ConfirmDialog).

"Add Service" button in PageHeader action opens ServiceDialog.

### 5.4 Create `src/app/(tenant)/services/page.tsx`

Server component. Checks role + module, fetches services via action, passes to client.

```tsx
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule, requireRole } from '@/lib/tenant-helpers'
import { PageHeader } from '@/components/page-header'
import { getServices } from './actions'
import { ServicesClient } from './services-client'

export default async function ServicesPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  requireRole(session.user.role, ['clinic_admin'])

  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'booking_portal')

  const services = await getServices()

  return (
    <>
      <PageHeader title="Services" description="Manage dental services offered by your clinic" />
      <ServicesClient services={services} />
    </>
  )
}
```

---

## Task 6: Working Hours

### 6.1 Create `src/app/(tenant)/working-hours/actions.ts`

Server actions:
- `getWorkingHours()` - fetches all working hours from tenant schema, grouped by doctor_id (NULL = clinic default)
- `getDoctors()` - `SELECT id, name FROM "{schema}".users WHERE role = 'doctor' AND is_active = true ORDER BY name`
- `saveWorkingHours(doctorId: string | null, hours: WorkingHourEntry[])` - DELETE existing for this doctor_id, INSERT new rows. Uses a transaction via multiple raw queries.

`WorkingHourEntry` type:
```ts
interface WorkingHourEntry {
  dayOfWeek: number      // 0-6
  startTime: string      // "09:00"
  endTime: string        // "17:00"
  isActive: boolean      // false = day off
}
```

### 6.2 Create `src/app/(tenant)/working-hours/hours-grid.tsx`

Client component. Visual 7-day grid editor.

Layout:
- Tabs: "Clinic Default" tab + one tab per active doctor (fetched from server)
- Each tab shows 7 rows (Monday through Sunday)
- Each row: Day name label, Start time input (type="time"), End time input (type="time"), "Day Off" Switch
- When "Day Off" is toggled on, time inputs are disabled and grayed out
- Save button per tab
- Default hours: 09:00 to 17:00, active for Mon-Fri, day off for Sat-Sun

Uses `useTenant()` for primary color on the active tab indicator.

### 6.3 Create `src/app/(tenant)/working-hours/page.tsx`

Server component. Checks role (`clinic_admin`) + module (`booking_portal`). Fetches working hours and doctors list. Passes to `HoursGrid`.

---

## Task 7: Dashboard (Replace Placeholder)

### 7.1 Create `src/app/(tenant)/dashboard/actions.ts`

Server-side data fetching functions (not actual server actions, but async functions called from the server component):

- `getDashboardStats(schema: string, modules: string[])`:
  - Today's appointments: `SELECT COUNT(*) FROM "{schema}".appointments WHERE starts_at::date = CURRENT_DATE AND status != 'cancelled'`
  - Total patients: `SELECT COUNT(*) FROM "{schema}".patients WHERE is_active = true`
  - Pending appointments: `SELECT COUNT(*) FROM "{schema}".appointments WHERE status = 'scheduled'`
  - Revenue this month (if `billing` module enabled): `SELECT COALESCE(SUM(amount), 0) FROM "{schema}".payments WHERE paid_at >= date_trunc('month', CURRENT_DATE)`

- `getTodaySchedule(schema: string)`:
  ```sql
  SELECT
    a.id, a.starts_at, a.ends_at, a.status, a.notes,
    p.full_name AS patient_name,
    s.name AS service_name,
    u.name AS doctor_name
  FROM "{schema}".appointments a
  LEFT JOIN "{schema}".patients p ON p.id = a.patient_id
  LEFT JOIN "{schema}".services s ON s.id = a.service_id
  LEFT JOIN "{schema}".users u ON u.id = a.doctor_id
  WHERE a.starts_at::date = CURRENT_DATE
  ORDER BY a.starts_at
  ```

### 7.2 Rewrite `src/app/(tenant)/dashboard/page.tsx`

Replace the placeholder. Server component.

Layout:
1. **PageHeader** with title "Dashboard" and description "Welcome back, {name}"
2. **Stats row** (4 StatCard components in a grid):
   - Today's Appointments (CalendarDays icon)
   - Total Patients (Users icon)
   - Pending (Clock icon)
   - Revenue This Month (Receipt icon) or "N/A" if billing module disabled
3. **Quick Actions** row: "New Appointment" button (link to `/appointments/new`) + "Add Patient" button (link to `/patients/new`). Only show if relevant modules enabled.
4. **Today's Schedule** card:
   - If no appointments today: EmptyState with "No appointments today"
   - Otherwise: list of appointment rows with time, patient name, service, doctor (if multi-doctor), status badge
   - Status badge colors: scheduled=amber, confirmed=blue, completed=green, cancelled=gray
   - Each row clickable (links to appointment detail or opens modal)

**Grid layout:**
```
[stat] [stat] [stat] [stat]       <- 4 columns on desktop, 2 on mobile
[quick actions row]
[today's schedule - full width card]
```

---

## Task 8: Patient Management - List & Create

### 8.1 Create `src/app/(tenant)/patients/actions.ts`

Server actions:
- `getPatients()` - fetches patients with last appointment date:
  ```sql
  SELECT p.id, p.full_name, p.email, p.phone, p.date_of_birth, p.gender, p.is_active, p.created_at,
    (SELECT MAX(a.starts_at) FROM "{schema}".appointments a WHERE a.patient_id = p.id) AS last_visit
  FROM "{schema}".patients p
  WHERE p.is_active = true
  ORDER BY p.full_name
  ```
- `createPatient(formData: FormData)` - INSERT into patients table with parameterized values. Returns new patient ID.
- `updatePatient(id: string, formData: FormData)` - UPDATE patient record.
- `getPatient(id: string)` - SELECT single patient by ID with all fields.

### 8.2 Create `src/components/patients/patient-form.tsx`

Client component. Reusable form for add/edit patient.

Fields:
- Full Name (Input, required)
- Email (Input type="email")
- Phone (Input type="tel")
- Date of Birth (Input type="date")
- Gender (Select: Male, Female, Other, Prefer not to say)
- Blood Type (Select: A+, A-, B+, B-, AB+, AB-, O+, O-)
- Address (Textarea)
- Allergies (Textarea)
- Emergency Contact (Input)
- Medical History (Textarea)
- Notes (Textarea)

Props: `{ patient?: PatientRow, onSave: (formData) => Promise<void>, loading?: boolean }`

### 8.3 Create `src/app/(tenant)/patients/patient-dialog.tsx`

Dialog wrapper around PatientForm for the "Add Patient" action from the list page.

### 8.4 Create `src/app/(tenant)/patients/patients-client.tsx`

Client component. Uses DataTable with columns: Name, Email, Phone, Last Visit (formatted date or "Never"), Actions (View button linking to `/patients/[id]`).

Search by `full_name`. "Add Patient" button in header opens PatientDialog.

### 8.5 Create `src/app/(tenant)/patients/page.tsx`

Server component. Checks session + module (`patient_portal`). Fetches patients, passes to client.

### 8.6 Create `src/app/(tenant)/patients/new/page.tsx`

Full-page patient creation form (alternative to dialog). Uses PatientForm. On save, redirects to `/patients/[id]`.

---

## Task 9: Patient Detail

### 9.1 Create `src/app/(tenant)/patients/[id]/actions.ts`

Data fetching functions:
- `getPatientDetail(schema: string, id: string)` - full patient record
- `getPatientAppointments(schema: string, patientId: string)` - all appointments for this patient with service + doctor names, ordered by starts_at DESC
- `getPatientClinicalNotes(schema: string, patientId: string)` - clinical notes via JOIN through appointments:
  ```sql
  SELECT cn.id, cn.subjective, cn.objective, cn.assessment, cn.plan, cn.created_at,
    u.name AS doctor_name,
    a.starts_at AS appointment_date
  FROM "{schema}".clinical_notes cn
  JOIN "{schema}".appointments a ON a.id = cn.appointment_id
  LEFT JOIN "{schema}".users u ON u.id = cn.doctor_id
  WHERE a.patient_id = $1
  ORDER BY cn.created_at DESC
  ```

### 9.2 Create `src/components/patients/patient-detail.tsx`

Client component. Tabbed view using shadcn Tabs:

**Tab: Overview**
- Personal info card: name, email, phone, DOB (formatted), gender, blood type
- Emergency contact card
- Medical history card
- Allergies card (highlighted if present)
- Edit button opens PatientForm in a Dialog

**Tab: Appointments**
- Table of appointments: Date, Time, Service, Doctor, Status (badge), Actions
- "Book Appointment" button linking to `/appointments/new?patient={id}`
- EmptyState if no appointments

**Tab: Clinical Notes** (only shown if `clinical_notes` module enabled)
- Chronological list of notes
- Each note: date, doctor name, SOAP sections (Subjective, Objective, Assessment, Plan)
- "Add Note" button (only for doctors)
- EmptyState if no notes

**Tab: Billing** (only shown if `billing` module enabled)
- Placeholder: "Billing history coming in Phase 3"
- EmptyState with Receipt icon

### 9.3 Create `src/app/(tenant)/patients/[id]/page.tsx`

Server component. Fetches patient detail + appointments + clinical notes (if module enabled). Passes all data to PatientDetail client component.

```tsx
import { redirect, notFound } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { PageHeader } from '@/components/page-header'
import { getPatientDetail, getPatientAppointments, getPatientClinicalNotes } from './actions'
import { PatientDetail } from '@/components/patients/patient-detail'

export default async function PatientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await auth()
  if (!session?.user) redirect('/login')

  const tenant = await getTenantHeaders()
  const patient = await getPatientDetail(tenant.schema, id)
  if (!patient) notFound()

  const appointments = await getPatientAppointments(tenant.schema, id)
  const clinicalNotes = tenant.modules.includes('clinical_notes')
    ? await getPatientClinicalNotes(tenant.schema, id)
    : []

  return (
    <>
      <PageHeader title={patient.full_name} description="Patient details" />
      <PatientDetail
        patient={patient}
        appointments={appointments}
        clinicalNotes={clinicalNotes}
        modules={tenant.modules}
        userRole={session.user.role}
      />
    </>
  )
}
```

---

## Task 10: Appointment Calendar

### 10.1 Create `src/app/(tenant)/appointments/actions.ts`

Server actions:
- `getAppointments(schema: string, startDate: string, endDate: string, doctorId?: string)`:
  ```sql
  SELECT
    a.id, a.starts_at, a.ends_at, a.status, a.notes,
    p.id AS patient_id, p.full_name AS patient_name,
    s.name AS service_name, s.color AS service_color, s.duration_min,
    u.id AS doctor_id, u.name AS doctor_name
  FROM "{schema}".appointments a
  LEFT JOIN "{schema}".patients p ON p.id = a.patient_id
  LEFT JOIN "{schema}".services s ON s.id = a.service_id
  LEFT JOIN "{schema}".users u ON u.id = a.doctor_id
  WHERE a.starts_at >= $1 AND a.starts_at < $2
  ORDER BY a.starts_at
  ```
  (Add `AND a.doctor_id = $3` if doctorId provided)

- `getDoctorsList(schema: string)` - active doctors for column headers in multi-doctor view
- `updateAppointmentStatus(schema: string, id: string, status: string)` - UPDATE status with allowed transitions

### 10.2 Create `src/components/scheduling/appointment-card.tsx`

Client component. Small card displayed on the calendar timeline.

Props: `{ appointment: AppointmentRow, onClick: () => void }`

Shows: time range, patient name, service name. Background color based on status:
- scheduled: `bg-amber-50 border-amber-200 text-amber-800`
- confirmed: `bg-blue-50 border-blue-200 text-blue-800`
- completed: `bg-emerald-50 border-emerald-200 text-emerald-800`
- cancelled: `bg-slate-50 border-slate-200 text-slate-400 line-through`

Positioned absolutely in the timeline based on `starts_at` and `ends_at` times.

### 10.3 Create `src/components/scheduling/day-timeline.tsx`

Client component. Single-doctor day view.

Layout:
- Hours column on the left (08:00 to 20:00, configurable)
- Appointment cards positioned absolutely based on time
- Each hour row is 60px tall
- Current time indicator (red line) if viewing today
- Click on empty slot opens new appointment form with pre-filled time

Props: `{ appointments: AppointmentRow[], date: string, onSlotClick: (time: string) => void, onAppointmentClick: (id: string) => void }`

### 10.4 Create `src/components/scheduling/week-grid.tsx`

Client component. Multi-doctor week view.

Layout:
- Top row: doctor names as column headers
- Left column: hour labels
- Grid cells: appointment cards for each doctor in each time slot
- 7 days shown, with day navigation

Props: `{ appointments: AppointmentRow[], doctors: DoctorRow[], weekStart: string, onAppointmentClick: (id: string) => void }`

### 10.5 Create `src/app/(tenant)/appointments/appointments-client.tsx`

Client component. Main calendar container.

Features:
- Date navigation (previous/next day or week)
- "Today" button to jump to current date
- Toggle between day/week view (only in multi-doctor mode)
- "New Appointment" button linking to `/appointments/new`
- Renders DayTimeline or WeekGrid based on mode and `isMultiDoctor`
- Doctor filter dropdown (in multi-doctor mode)

Uses `useTenant()` for `isMultiDoctor` flag.

### 10.6 Create `src/app/(tenant)/appointments/page.tsx`

Server component. Fetches initial appointments for today (or current week). Passes to client component. Subsequent date changes fetch via server action calls from client.

---

## Task 11: New Appointment Form

### 11.1 Create `src/app/(tenant)/appointments/new/actions.ts`

Server actions:
- `searchPatients(schema: string, query: string)` - search patients by name/email/phone for autocomplete:
  ```sql
  SELECT id, full_name, email, phone
  FROM "{schema}".patients
  WHERE is_active = true AND (
    full_name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1
  )
  LIMIT 10
  ```
- `getActiveServices(schema: string)` - active services for dropdown
- `getAvailableSlotsForDate(schema: string, date: string, doctorId: string | null, serviceDuration: number)` - fetches working hours + existing appointments, calls the pure `getAvailableSlots()` function, returns result
- `createAppointment(schema: string, data: CreateAppointmentData)` - INSERT with double-booking check:
  1. First check: `SELECT COUNT(*) FROM appointments WHERE doctor_id = $1 AND status != 'cancelled' AND starts_at < $2 AND ends_at > $3`
  2. If count > 0, throw error "Time slot is no longer available"
  3. Otherwise INSERT appointment with status 'scheduled'
  4. Return new appointment ID

### 11.2 Create `src/components/scheduling/slot-picker.tsx`

Client component. Displays available slots for a selected date as clickable pill buttons.

Props: `{ slots: TimeSlot[], selectedSlot: string | null, onSelect: (time: string) => void }`

Available slots shown as outlined pills. Selected slot gets filled background using tenant primary color. Unavailable slots are disabled/grayed out.

### 11.3 Create `src/app/(tenant)/appointments/new/new-appointment-client.tsx`

Client component. Multi-step form:

1. **Patient selection:**
   - Search input with debounced autocomplete dropdown
   - Results show patient name, email
   - "Create New Patient" button (opens PatientDialog inline)
   - Pre-filled if `?patient={id}` in URL

2. **Service selection:**
   - Select dropdown of active services
   - Shows duration and price after selection

3. **Doctor selection** (only if multi-doctor mode):
   - Select dropdown of active doctors

4. **Date & Time:**
   - Date picker (native input type="date")
   - On date change, fetch available slots via server action
   - SlotPicker component displays slots
   - Selected slot highlighted

5. **Notes** (optional Textarea)

6. **Review & Submit:**
   - Summary of selected patient, service, doctor, date/time
   - "Book Appointment" button
   - On success: `toast.success("Appointment booked")`, redirect to `/appointments`

### 11.4 Create `src/app/(tenant)/appointments/new/page.tsx`

Server component. Fetches services list and doctors list. Passes to client form.

---

## Task 12: Appointment Detail Modal

### 12.1 Create `src/components/scheduling/appointment-modal.tsx`

Client component. Dialog/Sheet showing full appointment details.

Props: `{ appointment: AppointmentDetailRow | null, open: boolean, onOpenChange: (open: boolean) => void, onStatusChange: (id: string, status: string) => void, userRole: string }`

Layout:
- **Header:** "Appointment Details" title
- **Info section:**
  - Patient name (link to patient detail)
  - Service name + duration
  - Doctor name (if multi-doctor)
  - Date + time range
  - Status badge (large)
  - Notes

- **Actions section** (based on current status and user role):
  - Status: `scheduled` -> "Confirm" button (sets `confirmed`), "Cancel" button (sets `cancelled`)
  - Status: `confirmed` -> "Complete" button (sets `completed`), "Cancel" button
  - Status: `completed` -> "Add Clinical Note" button (links to note creation)
  - Status: `cancelled` -> no actions, grayed out display

- **Cancel confirmation:** Uses ConfirmDialog with destructive variant

### 12.2 Wire modal into `appointments-client.tsx`

When an AppointmentCard is clicked, open the AppointmentModal with that appointment's data. Status change calls the `updateAppointmentStatus` server action and refreshes the calendar data.

---

## Task 13: Public Booking Portal

### 13.1 Create `src/app/booking/actions.ts`

Server actions for public booking (no auth required, but tenant headers required):
- `getPublicDoctors(schema: string)` - active doctors with their next available slot:
  ```sql
  SELECT u.id, u.name, u.avatar_url
  FROM "{schema}".users u
  WHERE u.role = 'doctor' AND u.is_active = true
  ORDER BY u.name
  ```
- `getPublicServices(schema: string)` - active services (name, duration, price)
- `getPublicAvailableSlots(schema: string, doctorId: string, date: string, serviceDuration: number)` - uses availability engine
- `createPublicAppointment(schema: string, data: PublicBookingData)` - creates patient (or finds by email), creates appointment as 'scheduled'
  - First: `SELECT id FROM patients WHERE email = $1` to check existing
  - If not found: INSERT new patient
  - Then: double-booking check + INSERT appointment

### 13.2 Create `src/components/booking/doctor-first-flow.tsx`

Client component. Multi-step booking flow:

**Step 1: Choose Doctor**
- Grid of doctor cards (avatar, name)
- Each card shows doctor name and avatar (or initial)
- Clickable to proceed to step 2

**Step 2: Choose Service**
- List of services with name, duration, price
- Clickable cards

**Step 3: Choose Date & Time**
- Date picker
- SlotPicker showing available slots for selected doctor + date
- Availability fetched via server action

**Step 4: Your Details**
- Name (required), Email (required), Phone (required)
- Notes (optional)

**Step 5: Confirmation**
- Summary of booking
- "Book Appointment" button
- Success state with checkmark animation and booking details

### 13.3 Create `src/components/booking/single-page-flow.tsx`

Client component. All fields on one scrollable page:
- Service dropdown
- Doctor dropdown
- Date input
- Slot picker (updates when service/doctor/date change)
- Patient details (name, email, phone)
- Notes
- "Book Appointment" button
- Inline confirmation on success

### 13.4 Create `src/app/booking/page.tsx`

Server component. **No auth required.** Outside the `(tenant)` route group (no sidebar).

```tsx
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPublicDoctors, getPublicServices } from './actions'
import { DoctorFirstFlow } from '@/components/booking/doctor-first-flow'
import { SinglePageFlow } from '@/components/booking/single-page-flow'

export default async function BookingPage() {
  const h = await headers()
  const schema = h.get('x-tenant-schema')
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) redirect('/login')

  const modules = h.get('x-tenant-modules')?.split(',') ?? []
  if (!modules.includes('booking_portal')) redirect('/login')

  const tenantName = h.get('x-tenant-name') ?? 'Clinic'
  const primaryColor = h.get('x-tenant-primary') ?? '#6366f1'
  const logoUrl = h.get('x-tenant-logo') ?? ''
  const bookingFlow = h.get('x-tenant-booking-flow') ?? 'doctor_first'

  const [doctors, services] = await Promise.all([
    getPublicDoctors(schema),
    getPublicServices(schema),
  ])

  const commonProps = {
    doctors,
    services,
    clinicName: tenantName,
    primaryColor,
    logoUrl,
    schema,
  }

  return (
    <div className="min-h-screen bg-slate-50/80">
      {/* Clinic header */}
      <header className="bg-white border-b border-slate-200/60 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt={tenantName} className="w-8 h-8 rounded-lg object-contain" />
          ) : (
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{ backgroundColor: primaryColor }}>
              {tenantName.charAt(0)}
            </div>
          )}
          <span className="text-base font-semibold text-slate-900">{tenantName}</span>
          <span className="text-sm text-slate-400 ml-auto">Book an Appointment</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        {bookingFlow === 'single_page'
          ? <SinglePageFlow {...commonProps} />
          : <DoctorFirstFlow {...commonProps} />
        }
      </main>

      <footer className="text-center text-[11px] text-slate-400 py-6">
        Powered by <span className="font-semibold">DentoD</span>
      </footer>
    </div>
  )
}
```

### 13.5 Create `src/app/booking/layout.tsx`

Minimal layout (no sidebar, no auth). Just passes children through. May set dynamic metadata with clinic name.

```tsx
import { headers } from 'next/headers'
import type { Metadata } from 'next'

export async function generateMetadata(): Promise<Metadata> {
  const h = await headers()
  const name = h.get('x-tenant-name') ?? 'Clinic'
  return { title: `Book Appointment | ${name}` }
}

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
```

---

## Task 14: Clinical Notes

### 14.1 Create `src/app/(tenant)/patients/[id]/notes-actions.ts`

Server actions:
- `createClinicalNote(schema: string, data: { appointmentId: string, doctorId: string, subjective: string, objective: string, assessment: string, plan: string })` - INSERT into clinical_notes. Module-gated by `clinical_notes`.
- `getClinicalNotesForPatient(schema: string, patientId: string)` - already defined in Task 9.1 actions

### 14.2 Create `src/components/patients/clinical-note-form.tsx`

Client component. Dialog form for adding a clinical note.

Fields (SOAP format):
- Appointment (Select dropdown of patient's completed appointments without existing notes)
- Subjective (Textarea, "Patient's reported symptoms")
- Objective (Textarea, "Clinical findings")
- Assessment (Textarea, "Diagnosis / assessment")
- Plan (Textarea, "Treatment plan / next steps")

Props: `{ patientId: string, appointments: AppointmentRow[], open: boolean, onOpenChange, onSave }`

### 14.3 Create `src/components/patients/clinical-notes-list.tsx`

Client component. Renders chronological list of clinical notes.

Each note card:
- Header: date (formatted), doctor name, linked appointment date
- Body: SOAP sections as labeled blocks (only shown if not empty)
- Subtle card styling with left border using tenant primary color

Props: `{ notes: ClinicalNoteRow[], primaryColor: string }`

EmptyState when no notes: "No clinical notes yet" with Stethoscope icon.

### 14.4 Wire into Patient Detail

The PatientDetail component (Task 9.2) already has a Clinical Notes tab. It renders `ClinicalNotesList` and has an "Add Note" button that opens `ClinicalNoteForm`. The "Add Note" button is only visible for users with role `doctor` or `clinic_admin`.

---

## Task 15: Integration Test

### 15.1 Create `tests/phase2-tenant.spec.ts`

Playwright E2E test covering the full tenant staff flow:

1. **Login:** Navigate to tenant subdomain, login with test credentials
2. **Dashboard:** Verify stats cards render, today's schedule section visible
3. **Services:** Navigate to `/services`, add a service, verify it appears in table, edit it, toggle active
4. **Working Hours:** Navigate to `/working-hours`, set Monday hours to 09:00-17:00, save, verify persistence
5. **Patients:** Navigate to `/patients`, add a patient (full form), verify in list, click to view detail
6. **Patient Detail:** Verify tabs render (Overview, Appointments, Clinical Notes if module enabled)
7. **New Appointment:** Navigate to `/appointments/new`, search for patient, select service, pick date/slot, submit
8. **Appointment Calendar:** Verify the new appointment appears on today's calendar view
9. **Appointment Status:** Click appointment, confirm it, verify status badge changes
10. **Clinical Notes:** From patient detail, add a clinical note for the completed appointment
11. **Public Booking:** Navigate to tenant root (no auth), verify booking form loads, complete a booking
12. **Settings:** Navigate to `/settings`, change clinic name, verify update

Test setup:
- Uses a test tenant subdomain (e.g., `test-clinic.lvh.me:3000`)
- Seed script creates test tenant with all modules enabled and a test user
- Cleanup after test run

---

## File Creation Summary

### New files to create:

```
src/lib/tenant-helpers.ts
src/lib/tenant-nav.ts
src/components/tenant/tenant-context.tsx
src/components/tenant/tenant-shell.tsx
src/components/scheduling/availability-engine.ts
src/components/scheduling/appointment-card.tsx
src/components/scheduling/day-timeline.tsx
src/components/scheduling/week-grid.tsx
src/components/scheduling/slot-picker.tsx
src/components/scheduling/appointment-modal.tsx
src/components/patients/patient-form.tsx
src/components/patients/patient-detail.tsx
src/components/patients/clinical-note-form.tsx
src/components/patients/clinical-notes-list.tsx
src/components/booking/doctor-first-flow.tsx
src/components/booking/single-page-flow.tsx
src/app/(tenant)/layout.tsx
src/app/(tenant)/dashboard/page.tsx              (moved + rewritten)
src/app/(tenant)/dashboard/actions.ts
src/app/(tenant)/settings/page.tsx
src/app/(tenant)/settings/settings-client.tsx
src/app/(tenant)/settings/actions.ts
src/app/(tenant)/services/page.tsx
src/app/(tenant)/services/services-client.tsx
src/app/(tenant)/services/service-dialog.tsx
src/app/(tenant)/services/actions.ts
src/app/(tenant)/working-hours/page.tsx
src/app/(tenant)/working-hours/hours-grid.tsx
src/app/(tenant)/working-hours/actions.ts
src/app/(tenant)/appointments/page.tsx
src/app/(tenant)/appointments/appointments-client.tsx
src/app/(tenant)/appointments/actions.ts
src/app/(tenant)/appointments/new/page.tsx
src/app/(tenant)/appointments/new/new-appointment-client.tsx
src/app/(tenant)/appointments/new/actions.ts
src/app/(tenant)/patients/page.tsx
src/app/(tenant)/patients/patients-client.tsx
src/app/(tenant)/patients/patient-dialog.tsx
src/app/(tenant)/patients/actions.ts
src/app/(tenant)/patients/new/page.tsx
src/app/(tenant)/patients/[id]/page.tsx
src/app/(tenant)/patients/[id]/actions.ts
src/app/(tenant)/patients/[id]/notes-actions.ts
src/app/booking/page.tsx
src/app/booking/layout.tsx
src/app/booking/actions.ts
tests/phase2-tenant.spec.ts
```

### Files to modify:

```
src/app/page.tsx                    (add booking portal redirect)
src/app/dashboard/page.tsx          (delete after moving to (tenant) group)
```

### Files to delete:

```
src/app/dashboard/page.tsx          (replaced by src/app/(tenant)/dashboard/page.tsx)
```

---

## Execution Order

Tasks MUST be executed in this order due to dependencies:

1. **Task 1** (Context + Helpers) - foundation, no dependencies
2. **Task 2** (Layout Shell) - depends on Task 1
3. **Task 3** (Availability Engine) - pure function, no dependencies (can parallel with 1-2)
4. **Task 4** (Settings) - depends on Task 2 (needs layout)
5. **Task 5** (Services) - depends on Task 2
6. **Task 6** (Working Hours) - depends on Task 2
7. **Task 7** (Dashboard) - depends on Task 2
8. **Task 8** (Patients List & Create) - depends on Task 2
9. **Task 9** (Patient Detail) - depends on Task 8
10. **Task 10** (Appointment Calendar) - depends on Task 3, 5, 6
11. **Task 11** (New Appointment) - depends on Task 3, 8, 10
12. **Task 12** (Appointment Detail Modal) - depends on Task 10
13. **Task 13** (Public Booking) - depends on Task 3, 11
14. **Task 14** (Clinical Notes) - depends on Task 9
15. **Task 15** (Integration Test) - depends on all above

**Parallelizable groups:**
- Group A (no deps): Task 1, Task 3
- Group B (after Task 2): Task 4, 5, 6, 7, 8 (all independent)
- Group C (after Group B): Task 9, 10, 14
- Group D (after Group C): Task 11, 12
- Group E (after Group D): Task 13
- Group F (final): Task 15
