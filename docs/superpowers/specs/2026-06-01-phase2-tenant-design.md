# DentoD Phase 2 — Tenant Staff Experience: Design Spec

**Date:** 2026-06-01
**Status:** Draft
**Scope:** Tenant staff shell, clinic settings, services, working hours, appointment scheduling, public booking portal, patient management, clinical notes
**Depends on:** Phase 1 (Super Admin) complete. Main spec at `docs/superpowers/specs/2026-05-31-dentod-design.md`

---

## 1. Goal

After Zo provisions a clinic in the admin panel, the clinic admin logs into their subdomain and finds a fully functional dental practice management system — collapsible sidebar, real dashboard with today's appointments, services/working hours management, appointment calendar, public patient booking portal, patient records, and clinical notes. Production-quality UI using the same design language as the admin panel (Outfit font, indigo accent, soft shadows) but with the clinic's own branding colors applied.

---

## 2. What Exists (Phase 1)

- Tenant login page at `/login` — shows clinic name/logo, authenticates against `tenant_schema.users`
- Basic dashboard placeholder at `/dashboard` — just shows "Clinic is ready"
- Proxy injects tenant headers: `x-tenant-id`, `x-tenant-schema`, `x-tenant-name`, `x-tenant-primary`, `x-tenant-secondary`, `x-tenant-mode`, `x-tenant-logo`, `x-tenant-modules`, `x-tenant-multi-doctor`, `x-tenant-booking-flow`
- Auth supports tenant staff with roles: `clinic_admin`, `doctor`, `receptionist`, `billing_staff`
- 19 tenant tables exist in each tenant schema
- Module gating via `x-tenant-modules` header (comma-separated keys from package)

---

## 3. Tenant Layout & Sidebar

### Collapsible Sidebar

Same pattern as admin shell but branded per clinic:
- **Logo area:** Clinic logo (from `x-tenant-logo`) or first-letter avatar using primary color
- **Nav items:** Dynamic based on enabled modules + user role
- **Collapse:** 248px expanded / 68px collapsed, persisted in localStorage per tenant
- **Mobile:** Sheet overlay from left
- **User section:** Avatar, name, role badge, sign out
- **Branding:** Primary color used for active nav accent, avatar background

### Navigation Items

Static items (always visible):
- Dashboard (LayoutDashboard icon) → `/dashboard`
- Settings (Settings icon) → `/settings` — clinic_admin only

Module-gated items (only shown if module enabled AND role has access):
| Nav Item | Module Key | Roles | Path |
|---|---|---|---|
| Appointments | `booking_portal` | clinic_admin, doctor, receptionist | `/appointments` |
| Patients | `patient_portal` | clinic_admin, doctor, receptionist | `/patients` |
| Services | `booking_portal` | clinic_admin | `/services` |
| Working Hours | `booking_portal` | clinic_admin | `/working-hours` |
| Billing | `billing` | clinic_admin, billing_staff | `/billing` |

The sidebar reads modules from a React context populated by the tenant layout.

---

## 4. Dashboard (`/dashboard`)

Real dashboard replacing the placeholder. Server component fetching from tenant schema.

### Stats Row (4 cards)
- **Today's Appointments:** count of appointments with `start_at` today
- **Total Patients:** count from patients table
- **Pending Appointments:** count where status = 'pending'
- **Revenue This Month:** sum of payments this month (or "N/A" if billing module not enabled)

### Today's Schedule
List of today's appointments in chronological order:
- Time (start_at formatted)
- Patient name
- Service name
- Doctor name (if multi-doctor)
- Status badge (pending/confirmed/completed/cancelled)
- Click → opens appointment detail

### Quick Actions
- "New Appointment" button → `/appointments/new`
- "Add Patient" button → `/patients/new`

---

## 5. Clinic Settings (`/settings`)

Clinic admin only. Tabbed page:

### Tab: General
- Clinic name (editable)
- Logo upload/change
- Primary color + Secondary color (ColorPicker)
- Default mode (Light/Dark)

### Tab: Scheduling
- Multi-doctor toggle (Switch) — gated by `multi_doctor` module
- Booking flow (Doctor First / Single Page radio) — gated by `booking_portal` module
- Reminder hours before (number input) — gated by `reminders` module

All changes save via server action, update tenant record in public schema, bust the proxy cache for this subdomain.

---

## 6. Services Management (`/services`)

Clinic admin only. CRUD for dental services.

### List View
Data table with columns: Name, Duration (minutes), Price (formatted), Active (toggle), Actions (edit/delete)

### Add/Edit
Dialog form: Name, Duration (number, minutes), Price (number), Active toggle.

Server actions query `tenant_schema.services` via raw SQL using `x-tenant-schema` header.

---

## 7. Working Hours (`/working-hours`)

Clinic admin only. Visual grid for setting clinic and doctor schedules.

### Layout
- Tab for "Clinic Default" + one tab per doctor
- 7-day grid (Mon-Sun), each row: day name, start time, end time, "Day Off" toggle
- Save button per tab
- Working hours stored in `tenant_schema.working_hours`

---

## 8. Appointment Calendar (`/appointments`)

### Calendar Views

**Single-Doctor Mode** (`is_multi_doctor: false`):
- Day timeline view — hours 08:00-18:00 as rows, appointments as positioned blocks
- Week strip navigation at top
- Status color coding: pending=amber, confirmed=blue, completed=green, cancelled=gray

**Multi-Doctor Mode** (`is_multi_doctor: true`):
- Week grid — doctors as columns, hours as rows
- Each doctor column shows their appointments

### New Appointment (`/appointments/new`)
Form: Select patient (search/create), select service, select doctor (if multi-doctor), pick date, pick available time slot (from availability engine), notes. Server action creates appointment with double-booking check.

### Appointment Detail
Modal/drawer showing: patient info, service, time, status, notes. Actions: confirm, complete, cancel, reschedule.

### Availability Engine
Reuse the pure `getAvailableSlots()` function pattern from the main spec. Takes working hours + existing appointments + date → returns available slots.

---

## 9. Public Booking Portal

Accessible at `clinicname.lvh.me:3000` without login (root `/` path when no session).

### Doctor-First Flow (default)
1. Grid of active doctors with name and next available slot
2. Select doctor → select service
3. Calendar with available slots
4. Patient details form (name, email, phone) → creates appointment as 'pending'
5. Confirmation screen

### Single-Page Flow
All on one page: service dropdown, doctor dropdown, date picker, slot picker, patient form, submit.

Both flows use tenant branding (primary/secondary colors, logo). Feature-gated by `booking_portal` module.

---

## 10. Patient Management (`/patients`)

### Patient List
Searchable data table: Name, Email, Phone, Last Visit (from latest appointment), Actions.
"Add Patient" button.

### Add/Edit Patient
Dialog or page form: Name, Email, Phone, DOB, Gender, Blood Type, Emergency Contact (JSON fields), Medical History (JSON).

### Patient Detail (`/patients/[id]`)
Tabbed view:
- **Overview:** Personal info, emergency contact, medical history
- **Appointments:** List of all appointments for this patient
- **Clinical Notes:** Notes from doctors (if `clinical_notes` module enabled)
- **Billing:** Invoices for this patient (if `billing` module enabled) — placeholder for Phase 3

---

## 11. Clinical Notes

Gated by `clinical_notes` module.

### Adding Notes
From the patient detail page or appointment detail. Doctor writes free-form text content linked to an appointment.

### Viewing Notes
Chronological list on patient detail → Clinical Notes tab. Each note shows: date, doctor name, content.

---

## 12. Tenant Prisma Queries

All tenant data access uses raw SQL via `prisma.$queryRawUnsafe()` with the schema from `x-tenant-schema` header. Pattern:

```ts
const h = await headers()
const schema = h.get('x-tenant-schema')
if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) throw new Error('Invalid tenant')

const rows = await prisma.$queryRawUnsafe<T[]>(
  `SELECT ... FROM "${schema}".table_name WHERE ... = $1`,
  param1
)
```

Schema name ALWAYS validated with regex before SQL interpolation. User data ALWAYS passed as parameterized values ($1, $2...).

---

## 13. Module Gating

### Server-side
Each server action checks if the required module is enabled:
```ts
const modules = h.get('x-tenant-modules')?.split(',') ?? []
if (!modules.includes('booking_portal')) throw new Error('Feature not available')
```

### Client-side
A `TenantContext` React context provides modules array. Sidebar items and UI elements conditionally render based on enabled modules.

---

## 14. UI Design

- **Same design system as Phase 1:** Outfit font, indigo accent (overridden by tenant primary color), soft shadows, rounded-2xl cards
- **Use `frontend-design` plugin** for all new components — distinctive, production-grade, not generic
- **Tenant branding:** Primary color from `x-tenant-primary` applied as CSS variable, used for active states, buttons, accents
- **Loading states:** Skeleton loaders on all data-fetching pages
- **Empty states:** Meaningful empty states with icons and action buttons
- **Responsive:** All pages work on mobile

---

## 15. File Structure

```
src/app/
  dashboard/page.tsx          — real dashboard (replace placeholder)
  settings/page.tsx           — clinic settings (tabbed)
  services/page.tsx           — services CRUD
  working-hours/page.tsx      — working hours grid
  appointments/page.tsx       — calendar
  appointments/new/page.tsx   — new appointment form
  patients/page.tsx           — patient list
  patients/new/page.tsx       — add patient
  patients/[id]/page.tsx      — patient detail (tabbed)
  booking/page.tsx            — public booking portal (no auth)
  layout.tsx                  — tenant layout with sidebar (replaces current bare layout)

src/components/tenant/
  tenant-shell.tsx            — sidebar + main content (like admin-shell)
  tenant-sidebar-nav.tsx      — module-gated nav items

src/components/scheduling/
  day-timeline.tsx
  week-grid.tsx
  appointment-card.tsx
  appointment-modal.tsx
  slot-picker.tsx
  availability-engine.ts      — pure function, no DB

src/components/patients/
  patient-form.tsx
  patient-detail.tsx
  clinical-notes-list.tsx

src/components/booking/
  doctor-first-flow.tsx
  single-page-flow.tsx
  booking-form.tsx
```

---

## 16. Out of Scope (Phase 2)

- Dental charting (FDI chart, tooth conditions, 5-surface detail)
- Treatment plans
- Prescriptions
- X-ray uploads
- Post-op instructions
- Billing & invoicing (full CRUD — placeholder tab only)
- Insurance
- Financial reports
- Email notifications (Resend integration)
- Patient portal (patient self-service login)
