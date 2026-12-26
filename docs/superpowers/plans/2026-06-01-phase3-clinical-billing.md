# Phase 3 -- Clinical Tools & Billing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Deliver full clinical charting (FDI dental chart with 5-surface detail), treatment plan tracking, prescriptions, x-ray uploads, post-op instructions, billing/invoicing with insurance split, payment recording, and financial reports with CSV export.

**Architecture:** Server components for data-fetching pages, client components for interactive UI (dental chart, surface panel, invoice builder). All tenant data via `prisma.$queryRawUnsafe()` for SELECTs and `prisma.$executeRawUnsafe()` for mutations, with schema from `getTenantHeaders()`. Module gating via `requireModule()`. File uploads use `fs/promises` to `/public/tenants/{subdomain}/`. New patient detail tabs are lazy-loaded client components gated by module keys.

**Tech Stack:** Next.js 16 (App Router, `proxy.ts`), Prisma 7 (`@prisma/adapter-pg`, raw SQL), NextAuth (credentials), Tailwind v4 (CSS-only), shadcn/ui components (base-ui), Lucide icons, sonner toasts, Outfit font.

---

## Existing Components (reuse these, do NOT recreate)

| Component | Path | Purpose |
|---|---|---|
| `StatCard` | `src/components/stat-card.tsx` | Stats row card with icon, value, trend |
| `PageHeader` | `src/components/page-header.tsx` | Page title + description + action button |
| `DataTable` | `src/components/data-table.tsx` | Searchable data table with loading/empty states |
| `EmptyState` | `src/components/empty-state.tsx` | Empty state with icon, title, description, action |
| `ConfirmDialog` | `src/components/confirm-dialog.tsx` | Confirm/destructive action dialog |
| `PatientDetail` | `src/components/patients/patient-detail.tsx` | Patient tabbed detail (extend with new tabs) |
| `PatientForm` | `src/components/patients/patient-form.tsx` | Patient create/edit form |
| `ClinicalNoteForm` | `src/components/patients/clinical-note-form.tsx` | SOAP note dialog form |
| `ClinicalNotesList` | `src/components/patients/clinical-notes-list.tsx` | Clinical notes list display |
| All shadcn/ui | `src/components/ui/*.tsx` | button, input, label, select, switch, checkbox, radio-group, textarea, card, table, tabs, badge, skeleton, avatar, separator, scroll-area, dialog, alert-dialog, dropdown-menu, tooltip, sheet, sonner, sidebar |

## Auth & Data Patterns (MUST follow exactly)

- **Session check:** `const session = await auth(); if (!session?.user) redirect('/login')`
- **Tenant headers:** `const tenant = await getTenantHeaders()` from `@/lib/tenant-helpers`
- **Module gating:** `requireModule(tenant.modules, 'module_key')` -- throws if not enabled
- **Role gating:** `requireRole(session.user.role, ['clinic_admin', 'doctor'])` -- throws if not allowed
- **Raw SQL SELECT:** `prisma.$queryRawUnsafe<T[]>(\`SELECT ... FROM "${schema}".table WHERE col = $1\`, param)`
- **Raw SQL MUTATION:** `prisma.$executeRawUnsafe(\`INSERT INTO "${schema}".table ...\`, ...params)`
- **Raw SQL INSERT RETURNING:** `prisma.$queryRawUnsafe<T[]>(\`INSERT INTO ... RETURNING *\`, ...params)`
- **Prisma import:** `import { prisma } from '@/lib/db'`
- **User roles:** `clinic_admin`, `doctor`, `receptionist`, `billing_staff`
- **Toast:** `import { toast } from 'sonner'` then `toast.success(...)` / `toast.error(...)`
- **Revalidation:** `revalidatePath('/path')` after mutations in server actions
- **Date handling:** Use local dates, NOT `toISOString()` (timezone issues)
- **TIME columns:** Return as Date objects from Prisma adapter-pg -- use `getUTCHours()`/`getUTCMinutes()`

## CRITICAL DDL Column Name Notes (from `src/lib/tenant-ddl.ts`)

These are the ACTUAL column names. The spec sometimes uses different names. Always use DDL truth:

| Table | Column | Note |
|---|---|---|
| `dental_charts` | `patient_id` (UNIQUE) | One chart per patient. Columns: id, patient_id, created_at, updated_at |
| `tooth_conditions` | `chart_id`, `tooth_number` (INT), `surface` (TEXT nullable), `condition`, `notes`, `recorded_at` | No `tooth_name` column |
| `treatment_plans` | `patient_id`, `title`, `description`, `status` (default 'draft'), `created_by` | Status is 'draft' not 'active' by default. No `teeth` or `sessions_total` column |
| `treatment_sessions` | `plan_id`, `appointment_id`, `session_number`, `notes`, `status` (default 'pending'), `completed_at` | No `sequence` column -- it is `session_number` |
| `prescriptions` | `patient_id`, `appointment_id`, `doctor_id`, `medications` (JSONB, default '[]'), `notes`, `issued_at` | Column is `medications` NOT `items` |
| `xrays` | `patient_id`, `appointment_id`, `url`, `type` (TEXT), `notes`, `taken_at` | Has `type` not `tooth_number`. Use `type` to store FDI reference or descriptive type |
| `post_op_templates` | `title`, `content`, `service_id`, `is_default` | Has `title` not `name`. Has `service_id` and `is_default` |
| `post_op_instructions` | `patient_id`, `appointment_id`, `template_id`, `content`, `sent_at` | Has `template_id` FK, `sent_at` for email tracking |
| `invoices` | `patient_id`, `appointment_id`, `invoice_number` (UNIQUE), `status`, `subtotal`, `discount`, `tax`, `total`, `notes`, `due_date`, `issued_at` | NO insurance columns. Insurance split must be calculated from line items or stored in notes/discount |
| `invoice_items` | `invoice_id`, `service_id`, `description`, `quantity`, `unit_price`, `total` | Has `service_id` FK |
| `payments` | `invoice_id`, `amount`, `method` (default 'cash'), `reference`, `notes`, `paid_at` | Has `reference` for transaction IDs |

**Insurance gap:** The DDL has no `insurance_percentage`, `insurance_amount`, or `patient_amount` columns on `invoices`. Strategy: Use the `discount` column for insurance amount, and store insurance metadata in `notes` as a JSON string, OR treat insurance split as a display-only calculation (insurance % from patient record applied to subtotal). The plan uses the display-only approach -- insurance is calculated at render time from patient insurance data + invoice subtotal.

**Patient insurance fields gap:** The `patients` table has no `insurance_provider`, `policy_number`, or `copay_percentage` columns. These need to be stored in the existing `notes` or `medical_history` field as structured data, OR we add columns. Strategy: Store insurance info in a new JSONB approach -- use the `medical_history` TEXT field is not ideal. Best approach: We will NOT add DDL columns (Phase 3 scope). Instead, insurance split on invoices will be a manual percentage input at invoice creation time, stored as the `discount` field value, with `notes` storing `{"insurance_provider":"...","insurance_pct":80}` JSON.

---

## Task 1: Dental Chart Data Layer & Server Actions

### Files to create:
- `src/app/(tenant)/patients/[id]/chart-actions.ts`

### What to build:

Server actions for dental chart CRUD:

```ts
'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

// Types
export interface DentalChartRow {
  id: string
  patient_id: string
  created_at: string
  updated_at: string
}

export interface ToothConditionRow {
  id: string
  chart_id: string
  tooth_number: number
  surface: string | null
  condition: string
  notes: string | null
  recorded_at: string
}

// Get or create chart for a patient
export async function getOrCreateChart(patientId: string): Promise<{
  chart: DentalChartRow
  conditions: ToothConditionRow[]
}> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'dental_charting')
  const schema = tenant.schema

  // Try to find existing chart
  let charts = await prisma.$queryRawUnsafe<DentalChartRow[]>(
    `SELECT id, patient_id, created_at, updated_at
     FROM "${schema}".dental_charts
     WHERE patient_id = $1 LIMIT 1`,
    patientId
  )

  // Auto-create if none exists
  if (charts.length === 0) {
    charts = await prisma.$queryRawUnsafe<DentalChartRow[]>(
      `INSERT INTO "${schema}".dental_charts (patient_id)
       VALUES ($1)
       RETURNING id, patient_id, created_at, updated_at`,
      patientId
    )
  }

  const chart = charts[0]

  // Get all conditions for this chart
  const conditions = await prisma.$queryRawUnsafe<ToothConditionRow[]>(
    `SELECT id, chart_id, tooth_number, surface, condition, notes, recorded_at
     FROM "${schema}".tooth_conditions
     WHERE chart_id = $1
     ORDER BY tooth_number, surface`,
    chart.id
  )

  return { chart, conditions }
}

// Save conditions for a specific tooth (upsert pattern: delete old + insert new)
export async function saveToothConditions(
  chartId: string,
  toothNumber: number,
  surfaces: { surface: string; condition: string }[],
  notes: string | null
): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'dental_charting')
  const schema = tenant.schema

  // Delete existing conditions for this tooth
  await prisma.$executeRawUnsafe(
    `DELETE FROM "${schema}".tooth_conditions
     WHERE chart_id = $1 AND tooth_number = $2`,
    chartId, toothNumber
  )

  // Insert new conditions
  for (const s of surfaces) {
    if (s.condition && s.condition !== 'none') {
      await prisma.$executeRawUnsafe(
        `INSERT INTO "${schema}".tooth_conditions (chart_id, tooth_number, surface, condition, notes)
         VALUES ($1, $2, $3, $4, $5)`,
        chartId, toothNumber, s.surface, s.condition, notes
      )
    }
  }

  // Update chart updated_at
  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".dental_charts SET updated_at = now() WHERE id = $1`,
    chartId
  )

  revalidatePath('/patients')
}
```

### Verification:
- TypeScript compiles with no errors
- Column names match DDL exactly: `chart_id`, `tooth_number`, `surface`, `condition`, `notes`, `recorded_at`
- Uses `$queryRawUnsafe` for SELECTs and INSERT RETURNING, `$executeRawUnsafe` for DELETE/INSERT/UPDATE
- Module gated with `dental_charting`

---

## Task 2: Dental Chart Component (FDI Tooth Map)

### Files to create:
- `src/components/patients/dental-chart.tsx`

### What to build:

A `'use client'` component rendering 32 adult teeth in FDI numbering across 4 quadrants.

**Layout:**
```
Upper Right (Q1): 18 17 16 15 14 13 12 11  |  Upper Left (Q2): 21 22 23 24 25 26 27 28
Lower Right (Q4): 48 47 46 45 44 43 42 41  |  Lower Left (Q3): 31 32 33 34 35 36 37 38
```

Each tooth is a clickable box (~40x48px) showing the FDI number. A horizontal divider separates upper and lower jaws. A vertical midline separates left and right.

**Color coding per tooth (overall condition):**
- Gray (`bg-slate-100 border-slate-300`): Not assessed (no conditions recorded)
- Green (`bg-emerald-100 border-emerald-400`): All surfaces healthy
- Yellow (`bg-amber-100 border-amber-400`): Has caries or fracture
- Indigo (`bg-indigo-100 border-indigo-400`): Has filling, crown, root canal, implant, veneer
- Red (`bg-red-100 border-red-400`): Missing/extracted

Priority: Red > Yellow > Indigo > Green > Gray (worst condition wins for overall color).

**Props:**
```tsx
interface DentalChartProps {
  conditions: ToothConditionRow[]
  selectedTooth: number | null
  onSelectTooth: (toothNumber: number) => void
}
```

**Logic:**
- Group `conditions` by `tooth_number`
- For each tooth, determine overall color from its conditions
- Clicking a tooth calls `onSelectTooth(toothNumber)`
- Selected tooth gets a ring/outline highlight

**Tooth name mapping:** Include a constant `TOOTH_NAMES: Record<number, string>` with all 32 FDI teeth mapped to names (e.g., `11: 'Upper Right Central Incisor'`).

### Verification:
- All 32 teeth rendered in correct FDI order
- Color coding matches spec exactly
- Selected tooth visually highlighted
- Responsive: wraps gracefully on mobile

---

## Task 3: 5-Surface Detail Panel

### Files to create:
- `src/components/patients/tooth-surface-panel.tsx`

### What to build:

A `'use client'` slide-out panel (or inline expansion below the chart) that appears when a tooth is selected.

**Header:** Tooth number + name (e.g., "Tooth 11 -- Upper Right Central Incisor")

**Surface diagram:** A cross/plus shape rendered with divs/SVG:
```
       [B]
  [M]  [O]  [D]
       [L]
```
- B = Buccal (top), L = Lingual (bottom), M = Mesial (left), D = Distal (right), O = Occlusal/Incisal (center)
- Each surface is a clickable square (~48x48px)
- Each surface is color-coded by its condition (same color map as spec section 3)
- Clicking a surface opens a dropdown/select to set the condition

**Condition options per surface:**
`['none', 'healthy', 'caries', 'filling', 'crown', 'root_canal', 'fracture', 'implant', 'veneer', 'missing']`

**Surface condition colors:**
| Condition | Color |
|---|---|
| none | `bg-slate-100` (gray) |
| healthy | `bg-emerald-400` (green) |
| caries | `bg-amber-400` (yellow) |
| filling | `bg-blue-400` |
| crown | `bg-purple-400` |
| root_canal | `bg-indigo-400` |
| fracture | `bg-orange-400` |
| implant | `bg-cyan-400` |
| veneer | `bg-teal-400` |
| missing | `bg-red-400` |

**Notes:** Textarea below the surface diagram for per-tooth notes.

**Save button:** Calls `saveToothConditions()` server action with the chart ID, tooth number, array of `{surface, condition}` for all 5 surfaces, and notes. Shows loading state, toast on success/error.

**Props:**
```tsx
interface ToothSurfacePanelProps {
  chartId: string
  toothNumber: number
  toothName: string
  existingConditions: ToothConditionRow[]
  onSaved: () => void
  onClose: () => void
}
```

**State management:**
- Initialize surface states from `existingConditions` (filter by this tooth's number)
- Track dirty state to warn before closing with unsaved changes

### Verification:
- Cross diagram renders correctly with 5 labeled surfaces
- Condition dropdowns work and change surface colors in real-time
- Save persists to DB via server action
- Toast feedback on save

---

## Task 4: Dental Chart Tab Integration

### Files to modify:
- `src/components/patients/patient-detail.tsx` (add Dental Chart tab)
- `src/app/(tenant)/patients/[id]/page.tsx` (pass chart data)

### Files to create:
- `src/components/patients/dental-chart-tab.tsx` (wrapper combining chart + panel)

### What to build:

**`dental-chart-tab.tsx`:** A `'use client'` wrapper component that:
1. Receives `chartId`, `conditions` as props (fetched server-side)
2. Renders `DentalChart` component
3. When a tooth is selected, renders `ToothSurfacePanel` below the chart
4. After save, calls `router.refresh()` to refetch data

**`patient-detail.tsx` changes:**
- Add new module check: `const hasDentalCharting = modules.includes('dental_charting')`
- Add `TabsTrigger` for "Dental Chart" (gated by `hasDentalCharting`)
- Add `TabsContent` rendering `DentalChartTab` component
- New props needed: `chartId: string | null`, `toothConditions: ToothConditionRow[]`

**`page.tsx` changes:**
- Import `getOrCreateChart` from chart-actions
- When `dental_charting` module enabled, call `getOrCreateChart(id)` in `Promise.all`
- Pass `chartId` and `toothConditions` to `PatientDetail`

**Tab order update:** Overview, Dental Chart, Appointments, Treatments, Clinical Notes, Prescriptions, X-Rays, Post-Op, Billing

### Verification:
- Dental Chart tab only appears when `dental_charting` module enabled
- Chart auto-creates on first view
- Selecting tooth opens surface panel
- Saving conditions updates chart colors

---

## Task 5: Treatment Plans CRUD

### Files to create:
- `src/app/(tenant)/patients/[id]/treatment-actions.ts`
- `src/components/patients/treatment-plans-tab.tsx`
- `src/components/patients/treatment-plan-form.tsx`
- `src/components/patients/treatment-session-list.tsx`

### What to build:

**`treatment-actions.ts`:** Server actions:

```ts
// Types
export interface TreatmentPlanRow {
  id: string
  patient_id: string
  title: string
  description: string | null
  status: string       // 'draft' | 'active' | 'completed' | 'cancelled'
  created_by: string | null
  created_at: string
  doctor_name: string | null
  total_sessions: number
  completed_sessions: number
}

export interface TreatmentSessionRow {
  id: string
  plan_id: string
  appointment_id: string | null
  session_number: number
  notes: string | null
  status: string       // 'pending' | 'completed'
  completed_at: string | null
  appointment_date: string | null
}
```

Actions:
- `getTreatmentPlans(patientId)` -- returns plans with session counts (use subquery for total/completed counts)
- `createTreatmentPlan(patientId, title, description, status, sessionsCount)` -- creates plan + N empty sessions
- `updateTreatmentPlan(planId, title, description, status)` -- updates plan fields
- `getTreatmentSessions(planId)` -- returns sessions with linked appointment date
- `completeSession(sessionId)` -- sets status='completed', completed_at=now()
- `linkSessionToAppointment(sessionId, appointmentId)` -- links session to appointment
- `updateSessionNotes(sessionId, notes)` -- updates session notes

All gated with `requireModule(tenant.modules, 'treatment_plans')`.

**`treatment-plans-tab.tsx`:** `'use client'` component:
- List of treatment plans as cards
- Each card shows: title, status badge, description preview, progress bar (completed/total sessions)
- Click a plan to expand and show session list
- "New Treatment Plan" button opens dialog
- Status badges: Draft (gray), Active (blue), Completed (green), Cancelled (red)

**`treatment-plan-form.tsx`:** Dialog form:
- Title (text input, required)
- Description (textarea)
- Status (select: draft/active/completed/cancelled)
- Number of sessions (number input, 1-20, only shown on create)
- Save button calls `createTreatmentPlan` or `updateTreatmentPlan`

**`treatment-session-list.tsx`:** Inline list below expanded plan:
- Each session shows: session number, status, linked appointment date (if any), notes preview
- "Complete" button on pending sessions
- "Link Appointment" dropdown to select from patient's appointments
- Notes edit inline
- Visual progress bar at top

### Verification:
- Plans CRUD works end-to-end
- Session progress bar shows correct ratio
- Completing a session updates progress
- Module gated

---

## Task 6: Treatment Plans Tab Integration

### Files to modify:
- `src/components/patients/patient-detail.tsx` (add Treatments tab)
- `src/app/(tenant)/patients/[id]/page.tsx` (fetch treatment plans)

### What to build:

- Add `hasTreatmentPlans = modules.includes('treatment_plans')` check
- Add `TabsTrigger` for "Treatments" tab (gated)
- Add `TabsContent` rendering `TreatmentPlansTab`
- New props: `treatmentPlans: TreatmentPlanRow[]`
- In `page.tsx`, fetch treatment plans when module enabled via `getTreatmentPlans(id)` in `Promise.all`
- Pass `appointments` to treatment tab for linking sessions

### Verification:
- Tab appears only when `treatment_plans` module enabled
- Plans listed with progress bars
- Sessions expandable and completable

---

## Task 7: Prescriptions CRUD & Tab

### Files to create:
- `src/app/(tenant)/patients/[id]/prescription-actions.ts`
- `src/components/patients/prescriptions-tab.tsx`
- `src/components/patients/prescription-form.tsx`
- `src/components/patients/prescription-print.tsx`

### What to build:

**`prescription-actions.ts`:** Server actions:

```ts
export interface PrescriptionRow {
  id: string
  patient_id: string
  appointment_id: string | null
  doctor_id: string | null
  medications: MedicationItem[]  // parsed from JSONB
  notes: string | null
  issued_at: string
  doctor_name: string | null
  appointment_date: string | null
}

export interface MedicationItem {
  drug: string
  dosage: string
  frequency: string
  duration: string
  notes?: string
}
```

Actions:
- `getPrescriptions(patientId)` -- list prescriptions with doctor name, appointment date joined
- `createPrescription(patientId, appointmentId, medications, notes)` -- insert with JSONB medications. Doctor from session.user.id
- `deletePrescription(prescriptionId)` -- soft delete or hard delete

Note: `medications` column is JSONB. Insert with `$1::jsonb` cast: `JSON.stringify(medications)` as parameter.

**`prescriptions-tab.tsx`:** `'use client'` component:
- Chronological list of prescriptions (cards or rows)
- Each shows: date, doctor name, medication summary (first 2-3 drugs), item count
- Click to expand and see full medication list
- "New Prescription" button (visible only for doctor/clinic_admin)
- "Print" button per prescription

**`prescription-form.tsx`:** Dialog form:
- Appointment select (optional, from patient's appointments)
- Dynamic medication rows (add/remove):
  - Drug name (text)
  - Dosage (text, e.g., "500mg")
  - Frequency (text, e.g., "3x daily")
  - Duration (text, e.g., "7 days")
  - Notes (text, optional)
- Start with 1 row, "Add Medication" button adds more
- Overall notes textarea
- Save button

**`prescription-print.tsx`:** Print-friendly view:
- Wrap in a div with `print:` Tailwind classes
- Clinic name + logo header
- Patient name, date
- Medications table (drug, dosage, frequency, duration)
- Doctor name + signature line
- "Print" button triggers `window.print()`
- Hide non-print UI elements with `print:hidden`

### Patient detail integration:
- Add `hasPrescriptions = modules.includes('prescriptions')`
- Add Prescriptions tab trigger + content
- New props: `prescriptions: PrescriptionRow[]`
- Fetch in page.tsx when module enabled

### Verification:
- Dynamic medication rows add/remove correctly
- JSONB stored and retrieved properly
- Print view renders clean layout
- Module gated, role gated (only doctor/clinic_admin can create)

---

## Task 8: X-Ray Uploads & Gallery

### Files to create:
- `src/app/(tenant)/patients/[id]/xray-actions.ts`
- `src/components/patients/xrays-tab.tsx`
- `src/components/patients/xray-upload-form.tsx`
- `src/components/patients/xray-lightbox.tsx`
- `src/app/api/upload/xray/route.ts`

### What to build:

**`src/app/api/upload/xray/route.ts`:** API route for file upload:

```ts
import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'xray_uploads')
  const schema = tenant.schema

  const formData = await req.formData()
  const file = formData.get('file') as File
  const patientId = formData.get('patientId') as string
  const type = formData.get('type') as string | null       // FDI number or descriptive type
  const notes = formData.get('notes') as string | null
  const appointmentId = formData.get('appointmentId') as string | null

  if (!file || !patientId) {
    return NextResponse.json({ error: 'File and patient ID required' }, { status: 400 })
  }

  // Build file path
  const subdomain = schema.replace('tenant_', '').replace(/_/g, '-')
  const timestamp = Date.now()
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const filename = `${timestamp}-${safeName}`
  const dirPath = path.join(process.cwd(), 'public', 'tenants', subdomain, 'xrays', patientId)
  const filePath = path.join(dirPath, filename)
  const url = `/tenants/${subdomain}/xrays/${patientId}/${filename}`

  // Write file
  await mkdir(dirPath, { recursive: true })
  const bytes = await file.arrayBuffer()
  await writeFile(filePath, Buffer.from(bytes))

  // Insert DB record
  await prisma.$executeRawUnsafe(
    `INSERT INTO "${schema}".xrays (patient_id, appointment_id, url, type, notes)
     VALUES ($1, $2, $3, $4, $5)`,
    patientId,
    appointmentId || null,
    url,
    type || null,
    notes || null
  )

  return NextResponse.json({ url })
}
```

**`xray-actions.ts`:** Server actions:
```ts
export interface XrayRow {
  id: string
  patient_id: string
  appointment_id: string | null
  url: string
  type: string | null
  notes: string | null
  taken_at: string
}
```
- `getXrays(patientId)` -- list x-rays ordered by taken_at DESC
- `deleteXray(xrayId)` -- delete record + file from disk (`fs/promises.rm`)

**`xrays-tab.tsx`:** `'use client'` grid gallery:
- Responsive grid (3-4 columns on desktop, 2 on mobile)
- Each card: image thumbnail (Next.js `<img>` with src from url), date, type/tooth reference, notes truncated
- Click thumbnail opens lightbox
- "Upload X-Ray" button opens upload dialog
- Delete button with confirm

**`xray-upload-form.tsx`:** Dialog with:
- File input (accept="image/*") with drag-and-drop area
- Type/tooth reference text input (optional, e.g., "Tooth 12" or "Panoramic")
- Notes textarea
- Appointment select (optional)
- Submit via `fetch('/api/upload/xray', { method: 'POST', body: formData })`
- Progress/loading state

**`xray-lightbox.tsx`:** Full-screen overlay dialog:
- Large image display
- Navigation arrows if multiple images
- Close button, notes display below image

### Patient detail integration:
- Add `hasXrays = modules.includes('xray_uploads')`
- Add X-Rays tab trigger + content
- New props: `xrays: XrayRow[]`

### Verification:
- File uploads to correct directory
- Images display in gallery
- Lightbox opens with full-size image
- Delete removes file from disk and DB
- Module gated

---

## Task 9: Post-Op Templates (Settings)

### Files to create:
- `src/app/(tenant)/settings/postop-actions.ts`
- `src/components/settings/postop-templates.tsx`
- `src/components/settings/postop-template-form.tsx`

### Files to modify:
- `src/app/(tenant)/settings/settings-client.tsx` (add Post-Op Templates section)
- `src/app/(tenant)/settings/page.tsx` (fetch templates data)

### What to build:

**`postop-actions.ts`:** Server actions:
```ts
export interface PostOpTemplateRow {
  id: string
  title: string
  content: string
  service_id: string | null
  is_default: boolean
  service_name: string | null
  created_at: string
}
```
- `getPostOpTemplates()` -- list templates with service name joined
- `createPostOpTemplate(title, content, serviceId, isDefault)` -- insert
- `updatePostOpTemplate(id, title, content, serviceId, isDefault)` -- update
- `deletePostOpTemplate(id)` -- delete

All gated with `requireModule(tenant.modules, 'post_op')` and `requireRole(session.user.role, ['clinic_admin'])`.

**`postop-templates.tsx`:** `'use client'` component:
- List of templates as cards showing title, content preview (truncated), linked service name
- Default badge on default templates
- Edit/Delete buttons per template
- "Add Template" button

**`postop-template-form.tsx`:** Dialog form:
- Title (text input, required)
- Content (textarea, large, required -- markdown/plain text)
- Service link (select from services, optional)
- Is Default (switch/checkbox)
- Save button

**Settings integration:**
- Add a new section/tab in settings-client.tsx for "Post-Op Templates" (gated by `post_op` module)
- Fetch templates in settings page.tsx and pass as prop

### Verification:
- Templates CRUD works
- Only clinic_admin can manage
- Module gated with `post_op`

---

## Task 10: Post-Op Instructions (Patient Tab)

### Files to create:
- `src/app/(tenant)/patients/[id]/postop-actions.ts`
- `src/components/patients/postop-tab.tsx`
- `src/components/patients/postop-form.tsx`
- `src/components/patients/postop-print.tsx`

### What to build:

**`postop-actions.ts`:** Server actions:
```ts
export interface PostOpInstructionRow {
  id: string
  patient_id: string
  appointment_id: string | null
  template_id: string | null
  content: string
  sent_at: string | null
  created_at: string
  template_title: string | null
  appointment_date: string | null
}
```
- `getPostOpInstructions(patientId)` -- list with template title + appointment date joined
- `createPostOpInstruction(patientId, appointmentId, templateId, content)` -- insert
- `deletePostOpInstruction(id)` -- delete
- `getPostOpTemplatesForSelect()` -- lightweight list of templates (id, title, content) for the dropdown

All gated with `requireModule(tenant.modules, 'post_op')`.

**`postop-tab.tsx`:** `'use client'` component:
- Chronological list of issued instructions
- Each shows: date, template name (or "Custom"), content preview
- Click to expand and view full content
- "Print" button per instruction
- "Issue Post-Op" button opens form dialog
- "Email to Patient" button shows toast: "Email integration coming soon"

**`postop-form.tsx`:** Dialog form:
- Template select (dropdown of templates -- selecting one pre-fills content)
- Content textarea (editable, pre-filled from template or empty for custom)
- Appointment select (optional)
- Save button

**`postop-print.tsx`:** Print layout:
- Clinic name + logo header
- Patient name, date
- Instruction content (rendered as formatted text)
- Footer with clinic contact info
- `window.print()` trigger

### Patient detail integration:
- Add `hasPostOp = modules.includes('post_op')`
- Add Post-Op tab trigger + content
- New props: `postOpInstructions: PostOpInstructionRow[]`

### Verification:
- Template selection pre-fills content
- Content is editable before save
- Print view renders clean
- Module gated

---

## Task 11: Billing -- Invoice List & Create

### Files to create:
- `src/app/(tenant)/billing/actions.ts`
- `src/app/(tenant)/billing/billing-client.tsx`
- `src/app/(tenant)/billing/new/page.tsx`
- `src/app/(tenant)/billing/new/invoice-form.tsx`

### Files to modify:
- `src/app/(tenant)/billing/page.tsx` (replace placeholder)

### What to build:

**`billing/actions.ts`:** Server actions:
```ts
export interface InvoiceRow {
  id: string
  invoice_number: string
  patient_id: string
  patient_name: string
  appointment_id: string | null
  status: string           // 'draft' | 'sent' | 'partially_paid' | 'paid'
  subtotal: number
  discount: number
  tax: number
  total: number
  notes: string | null
  due_date: string | null
  issued_at: string
  created_at: string
  paid_amount: number      // calculated from payments sum
}

export interface InvoiceItemRow {
  id: string
  invoice_id: string
  service_id: string | null
  description: string
  quantity: number
  unit_price: number
  total: number
}

export interface PaymentRow {
  id: string
  invoice_id: string
  amount: number
  method: string
  reference: string | null
  notes: string | null
  paid_at: string
}
```

Actions:
- `getInvoices(statusFilter?)` -- list invoices with patient name joined, plus `paid_amount` subquery from payments SUM
- `getNextInvoiceNumber()` -- generates next invoice number like `INV-YYYYMM-NNN` (query max existing, increment)
- `createInvoice(patientId, appointmentId, items, discount, tax, notes, dueDate, status)` -- creates invoice + invoice_items in sequence. Calculates subtotal from items, total = subtotal - discount + tax. Uses `$queryRawUnsafe` with INSERT RETURNING for the invoice, then `$executeRawUnsafe` for each item
- `getServices()` -- for service selection in line items

**Overdue logic:** Invoices with status 'sent' and `due_date < today` should display as "Overdue" in the UI. This is a display-only calculation, not stored. The query can include: `CASE WHEN status = 'sent' AND due_date < CURRENT_DATE THEN 'overdue' ELSE status END AS display_status`.

**`billing-client.tsx`:** `'use client'` component:
- DataTable with columns: Invoice #, Patient, Date, Amount, Status, Actions
- Status badges: Draft (gray), Sent (blue), Partially Paid (amber), Paid (green), Overdue (red)
- Search by patient name
- Status filter tabs/dropdown
- "New Invoice" button links to `/billing/new`
- Row click navigates to `/billing/[id]`

**`billing/page.tsx`:** Server component replacing placeholder:
- Auth + module check (`billing`)
- Fetch invoices
- Render `BillingClient`

**`billing/new/page.tsx`:** Server component:
- Auth + module + role check
- Fetch patients list, services list, next invoice number
- Render `InvoiceForm`

**`billing/new/invoice-form.tsx`:** `'use client'` form:
- Patient search/select (searchable dropdown from patients list)
- Appointment select (optional, filtered by selected patient)
- Invoice number (pre-filled, read-only)
- Dynamic line items (add/remove rows):
  - Description (text input or select from services -- selecting service fills description + price)
  - Quantity (number, default 1)
  - Unit price (number)
  - Line total (auto: qty * price, read-only)
- Subtotal (auto-calculated sum of line totals)
- Discount (number input, for insurance amount)
- Tax (number input)
- Total (auto: subtotal - discount + tax, read-only)
- Notes textarea (can include insurance metadata as JSON)
- Due date (date input, default 30 days from today)
- Action buttons: "Save as Draft" / "Save & Send"
- On save, redirect to `/billing/[id]`

### Verification:
- Invoice number auto-generates correctly
- Line items calculate totals
- Discount/tax/total math is correct
- Status transitions work
- Module and role gated

---

## Task 12: Billing -- Invoice Detail & Payments

### Files to create:
- `src/app/(tenant)/billing/[id]/page.tsx`
- `src/app/(tenant)/billing/[id]/invoice-detail.tsx`
- `src/components/billing/payment-form.tsx`
- `src/components/billing/invoice-print.tsx`

### Files to add to:
- `src/app/(tenant)/billing/actions.ts` (add detail + payment actions)

### What to build:

**Additional actions in `billing/actions.ts`:**
- `getInvoiceDetail(invoiceId)` -- full invoice with items + payments + patient info
- `getInvoiceItems(invoiceId)` -- line items
- `getInvoicePayments(invoiceId)` -- payment history
- `recordPayment(invoiceId, amount, method, reference, notes)` -- insert payment, update invoice status
- `updateInvoiceStatus(invoiceId, status)` -- for "Mark as Sent", "Mark as Paid" transitions

**Payment status logic:**
```
After recording payment:
  total_paid = SUM of all payments for this invoice
  if total_paid >= invoice.total  -> status = 'paid'
  else if total_paid > 0         -> status = 'partially_paid'
  else                           -> keep current status
```

**`billing/[id]/page.tsx`:** Server component:
- Auth + module check
- Fetch invoice detail, items, payments
- 404 if not found
- Render `InvoiceDetail`

**`billing/[id]/invoice-detail.tsx`:** `'use client'` component:
- Header section: Invoice # + status badge + date
- Patient info card
- Line items table (description, qty, unit price, total)
- Totals section: subtotal, discount, tax, total
- Payment history list (date, amount, method, reference)
- Remaining balance display
- Action buttons based on status:
  - Draft: "Mark as Sent" button
  - Sent: "Record Payment" button, "Mark as Paid" button
  - Partially Paid: "Record Payment" button, "Mark as Paid" button
  - Paid: No action buttons, show "Paid" confirmation
- "Print Invoice" button
- Back link to `/billing`

**`payment-form.tsx`:** Dialog form:
- Amount (number, pre-filled with remaining balance)
- Method select: Cash / Card / Bank Transfer / Insurance
- Reference (text, optional -- for transaction IDs)
- Date (date input, defaults to today)
- Notes textarea
- Save button

**`invoice-print.tsx`:** Print-friendly layout:
- Clinic logo + name + address header
- Invoice number, date, due date
- Patient name + contact
- Line items table
- Totals breakdown
- Payment history
- Balance due
- `window.print()` trigger
- `@media print` styles: hide buttons, full-width, clean borders

### Patient detail billing tab update:
- Replace the placeholder billing tab content in `patient-detail.tsx`
- Show list of invoices for this patient (filtered from all invoices)
- Add `patientInvoices: InvoiceRow[]` prop
- Each invoice row links to `/billing/[id]`
- "New Invoice" button links to `/billing/new?patient=[id]`

### Verification:
- Invoice detail renders all sections
- Payment recording updates status correctly
- Print view is clean and professional
- Status transitions are correct
- Balance calculation is accurate

---

## Task 13: Financial Reports

### Files to create:
- `src/app/(tenant)/reports/page.tsx`
- `src/app/(tenant)/reports/actions.ts`
- `src/app/(tenant)/reports/reports-client.tsx`
- `src/components/reports/monthly-revenue.tsx`
- `src/components/reports/aging-report.tsx`
- `src/components/reports/insurance-claims.tsx`
- `src/lib/csv-export.ts`

### What to build:

**`reports/actions.ts`:** Server actions:

```ts
// Monthly Revenue
export interface MonthlyRevenueData {
  total_revenue: number
  by_service: { service_name: string; total: number; count: number }[]
  by_doctor: { doctor_name: string; total: number; count: number }[]
}

// Aging Report
export interface AgingBucket {
  label: string          // "Current (0-30)", "31-60", "61-90", "90+"
  invoices: AgingInvoice[]
  total: number
}

export interface AgingInvoice {
  id: string
  invoice_number: string
  patient_name: string
  total: number
  paid_amount: number
  balance: number
  days_outstanding: number
  due_date: string | null
  issued_at: string
}
```

Actions:
- `getMonthlyRevenue(year, month)` -- queries payments in date range, joins to invoices/services/doctors for breakdown. Revenue = SUM of payments.paid_at within the month
- `getAgingReport()` -- queries invoices where status IN ('sent', 'partially_paid'), calculates days since issued_at or due_date, buckets into 0-30, 31-60, 61-90, 90+
- `getInsuranceClaims()` -- queries invoices with discount > 0 (proxy for insurance involvement). Returns list with manual status tracking (store claim status in invoice notes JSON)

All gated with `requireModule(tenant.modules, 'financial_reports')`.

**`csv-export.ts`:** Utility:
```ts
export function generateCSV(headers: string[], rows: (string | number)[][]): string {
  const headerLine = headers.map(h => `"${h}"`).join(',')
  const dataLines = rows.map(row => row.map(cell => `"${cell}"`).join(','))
  return [headerLine, ...dataLines].join('\n')
}

export function downloadCSV(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
```

**`reports/page.tsx`:** Server component:
- Auth + module check (`financial_reports`) + role check (`clinic_admin`, `billing_staff`)
- Render `ReportsClient` with modules prop (to conditionally show insurance tab)

**`reports-client.tsx`:** `'use client'` with tabs:
- Tab 1: Monthly Revenue
- Tab 2: Outstanding (Aging)
- Tab 3: Insurance Claims (only if `insurance` module enabled)

**`monthly-revenue.tsx`:** `'use client'`:
- Month/year selector (two dropdowns or date input)
- Fetch data on month change via server action
- StatCards: Total Revenue
- Table: service breakdown (service name, # invoices, total)
- Table: doctor breakdown (doctor name, # invoices, total)
- "Export CSV" button

**`aging-report.tsx`:** `'use client'`:
- Fetch aging data on mount
- 4 bucket cards with totals: Current, 31-60, 61-90, 90+
- Expandable table per bucket showing individual invoices
- Click invoice number links to `/billing/[id]`
- "Export CSV" button

**`insurance-claims.tsx`:** `'use client'`:
- Table of invoices with insurance (discount > 0)
- Columns: invoice #, patient, total, insurance amount (discount), status
- Status is display-only for now
- "Export CSV" button

### Verification:
- Monthly revenue calculates correctly from payments
- Aging buckets categorize correctly
- CSV exports download properly
- Insurance tab only shows when `insurance` module enabled
- Module and role gated

---

## Task 14: Sidebar Navigation Update

### Files to modify:
- `src/lib/tenant-nav.ts`

### What to build:

Add Reports nav item to `TENANT_NAV_ITEMS`:

```ts
import { LayoutDashboard, Settings, CalendarDays, Users, Stethoscope, Clock, Receipt, BarChart3, type LucideIcon } from 'lucide-react'

// Add after the Billing item:
{ label: 'Reports', href: '/reports', icon: BarChart3, moduleKey: 'financial_reports', roles: ['clinic_admin', 'billing_staff'] },
```

Final nav order:
1. Dashboard
2. Appointments (booking_portal)
3. Patients (patient_portal)
4. Services (booking_portal, clinic_admin)
5. Working Hours (booking_portal, clinic_admin)
6. Billing (billing, clinic_admin/billing_staff)
7. Reports (financial_reports, clinic_admin/billing_staff)
8. Settings (clinic_admin)

### Verification:
- Reports nav item appears only when `financial_reports` module enabled
- Only visible to clinic_admin and billing_staff
- Links to `/reports` correctly
- Icon renders properly

---

## Task 15: Full Patient Detail Tab Wiring & Final Integration

### Files to modify:
- `src/components/patients/patient-detail.tsx` (final version with ALL tabs)
- `src/app/(tenant)/patients/[id]/page.tsx` (final version fetching ALL data)
- `src/app/(tenant)/patients/[id]/actions.ts` (add any missing queries)

### What to build:

This task consolidates all patient detail tab additions from earlier tasks into the final working version.

**Final `patient-detail.tsx` props interface:**
```tsx
interface PatientDetailProps {
  patient: PatientRow
  appointments: AppointmentDetailRow[]
  clinicalNotes: ClinicalNoteRow[]
  modules: string[]
  userRole: string
  userId: string
  schema: string
  primaryColor?: string
  // Phase 3 additions:
  chartId: string | null
  toothConditions: ToothConditionRow[]
  treatmentPlans: TreatmentPlanRow[]
  prescriptions: PrescriptionRow[]
  xrays: XrayRow[]
  postOpInstructions: PostOpInstructionRow[]
  patientInvoices: InvoiceRow[]
  postOpTemplates: PostOpTemplateRow[]
}
```

**Final tab order in TabsList:**
1. Overview (always)
2. Dental Chart (gated: `dental_charting`)
3. Appointments (always)
4. Treatments (gated: `treatment_plans`)
5. Clinical Notes (gated: `clinical_notes`)
6. Prescriptions (gated: `prescriptions`)
7. X-Rays (gated: `xray_uploads`)
8. Post-Op (gated: `post_op`)
9. Billing (gated: `billing`)

**Final `page.tsx` data fetching:**
```tsx
const [
  appointments,
  clinicalNotes,
  chartData,
  treatmentPlans,
  prescriptions,
  xrays,
  postOpInstructions,
  patientInvoices,
  postOpTemplates,
] = await Promise.all([
  getPatientAppointments(tenant.schema, id),
  tenant.modules.includes('clinical_notes')
    ? getPatientClinicalNotes(tenant.schema, id)
    : Promise.resolve([]),
  tenant.modules.includes('dental_charting')
    ? getOrCreateChart(id)
    : Promise.resolve({ chart: null, conditions: [] }),
  tenant.modules.includes('treatment_plans')
    ? getTreatmentPlans(id)
    : Promise.resolve([]),
  tenant.modules.includes('prescriptions')
    ? getPrescriptions(id)
    : Promise.resolve([]),
  tenant.modules.includes('xray_uploads')
    ? getXrays(id)
    : Promise.resolve([]),
  tenant.modules.includes('post_op')
    ? getPostOpInstructions(id)
    : Promise.resolve([]),
  tenant.modules.includes('billing')
    ? getPatientInvoices(id)
    : Promise.resolve([]),
  tenant.modules.includes('post_op')
    ? getPostOpTemplatesForSelect()
    : Promise.resolve([]),
])
```

**Billing tab replacement:** Remove the EmptyState placeholder. Show a list of invoices for this patient with status badges, amounts, and links to `/billing/[id]`. Include "New Invoice" button linking to `/billing/new?patient=[patientId]`.

### Verification:
- All 9 tabs render correctly
- Each tab is individually module-gated
- Data fetching is parallelized with Promise.all
- No tab breaks when its module is disabled
- Build succeeds with no TypeScript errors
- All imports resolve correctly

---

## Execution Notes

### Build verification after each task:
Run `npm run build` (or equivalent) after completing each task to catch TypeScript errors early. Fix any issues before proceeding.

### File creation order matters:
Tasks 1-3 (dental chart) should be done together since they depend on each other. Tasks 5-6 (treatment plans), Task 7 (prescriptions), Task 8 (x-rays), Tasks 9-10 (post-op) are independent and can be parallelized. Tasks 11-12 (billing) depend on each other. Task 13 (reports) depends on billing being complete. Tasks 14-15 are final integration.

### Common pitfalls to avoid:
1. **Do NOT use `items` for prescriptions** -- the column is `medications` (JSONB)
2. **Do NOT assume insurance columns exist on invoices** -- they don't. Use `discount` field
3. **Do NOT use `name` for post-op templates** -- the column is `title`
4. **Do NOT forget `type` on xrays** -- it is TEXT, not `tooth_number`
5. **Do NOT use `toISOString()` for date comparisons** -- timezone issues
6. **Do NOT forget to cast JSONB** -- use `$1::jsonb` in SQL when inserting JSON
7. **Treatment plan default status is `'draft'`** not `'active'`
8. **`tooth_conditions.recorded_at`** exists and defaults to now(), separate from `created_at`
9. **`dental_charts.patient_id` is UNIQUE** -- one chart per patient, use INSERT ... ON CONFLICT if needed
10. **Base-ui Select shows value not label** -- use custom span inside SelectTrigger

### Suggested dependency graph:
```
Task 1 (chart actions) -> Task 2 (chart component) -> Task 3 (surface panel) -> Task 4 (chart tab)
Task 5 (treatment actions + components) -> Task 6 (treatment tab)
Task 7 (prescriptions) -- independent
Task 8 (x-rays) -- independent
Task 9 (post-op templates) -> Task 10 (post-op instructions)
Task 11 (billing list + create) -> Task 12 (billing detail + payments)
Task 12 -> Task 13 (reports)
Task 14 (nav update) -- independent
Task 15 (final wiring) -- depends on all above
```
