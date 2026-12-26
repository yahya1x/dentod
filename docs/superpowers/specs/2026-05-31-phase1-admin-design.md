# DentoD Phase 1 — Super Admin Platform: Design Spec

**Date:** 2026-05-31
**Status:** Draft
**Scope:** Super Admin panel — first-run setup, dashboard, package management, tenant provisioning & management
**Depends on:** Main spec at `docs/superpowers/specs/2026-05-31-dentod-design.md`

---

## 1. Goal

When the app runs for the first time, Zo (the platform owner) can create a super admin account, set up packages with modular feature toggles, and provision dental clinics — all from a polished, production-ready admin UI. No terminal commands. No CLI scripts. Everything managed through the browser.

---

## 2. Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js (latest stable, App Router) |
| Language | TypeScript (strict) |
| Database | PostgreSQL — `public` schema for platform data |
| ORM | Prisma (latest) with adapter-pg |
| Auth | NextAuth.js v5 (credentials provider, JWT strategy) |
| Styling | Tailwind CSS v4 (`@theme` in CSS, no tailwind.config.ts) + shadcn/ui |
| Icons | lucide-react |
| Validation | Zod (server actions) |
| Notifications | sonner (toast) |
| File uploads | Local filesystem (`/public/tenants/{subdomain}/`) |
| Deployment | AWS EC2 + PM2 |

---

## 3. Module Architecture — Plug-and-Play

### 3.1 Single Source of Truth: The Database

Modules are NOT hardcoded constants. The `public.modules` table defines every available module in the system:

```
modules
  id          TEXT PRIMARY KEY
  key         TEXT UNIQUE NOT NULL     -- e.g. 'booking_portal'
  name        TEXT NOT NULL            -- e.g. 'Booking Portal'
  description TEXT NOT NULL            -- e.g. 'Public online booking for patients'
  icon        TEXT                     -- lucide icon name, e.g. 'calendar'
  category    TEXT NOT NULL            -- e.g. 'core', 'clinical', 'billing'
  sort_order  INT NOT NULL DEFAULT 0   -- display order within category
  created_at  TIMESTAMPTZ DEFAULT now()
```

Packages reference modules through a join table:

```
package_modules
  package_id  TEXT NOT NULL REFERENCES packages(id) ON DELETE CASCADE
  module_key  TEXT NOT NULL REFERENCES modules(key) ON DELETE CASCADE
  PRIMARY KEY (package_id, module_key)
```

The `packages` table is simplified — no more `features text[]` column:

```
packages
  id          TEXT PRIMARY KEY
  name        TEXT UNIQUE NOT NULL
  description TEXT
  created_at  TIMESTAMPTZ DEFAULT now()
  updated_at  TIMESTAMPTZ DEFAULT now()
```

### 3.2 How Modules Are Resolved

When a tenant page loads:

1. Middleware reads tenant's `package_id` from `tenants` table
2. Queries `package_modules` join to get the list of enabled `module_key` values
3. Injects as header: `x-tenant-modules: booking_portal,dental_charting,...`
4. Server components and client components read from this header
5. Short TTL cache (60 seconds) on the middleware lookup — but DB is always truth

When Zo changes a package's modules in the admin panel, the change is immediately reflected for all tenants on that package after the cache expires (max 60 seconds).

### 3.3 Code-Side Module Registration

Each feature module is a self-contained folder under `src/modules/`:

```
src/modules/
  booking-portal/
    index.ts          -- exports module metadata (key, routes, sidebar items)
    routes/           -- page components
    actions/          -- server actions
    components/       -- module-specific components
  dental-charting/
    index.ts
    routes/
    actions/
    components/
  ...
```

Each module's `index.ts` exports a registration object:

```ts
export const module = {
  key: 'booking_portal',
  sidebarItems: [
    { label: 'Booking', href: '/booking', icon: 'calendar', roles: ['clinic_admin', 'receptionist'] }
  ],
}
```

A central registry (`src/lib/modules/registry.ts`) auto-discovers all modules and provides:
- `getModuleSidebarItems(enabledKeys: string[])` — returns sidebar items for enabled modules only
- `isModuleEnabled(key: string, enabledKeys: string[])` — check if a module is active

This means adding a new module is:
1. Add a row in the `modules` table (via admin UI or seed)
2. Create the `src/modules/{name}/` folder with code
3. Done — no editing registry files, sidebar configs, or middleware

### 3.4 Seeding Default Modules

On first run (or via `prisma db seed`), the 13 modules from the main spec are seeded:

| Key | Name | Category |
|---|---|---|
| `booking_portal` | Booking Portal | core |
| `reminders` | Reminders | core |
| `patient_portal` | Patient Portal | core |
| `multi_doctor` | Multi-Doctor | core |
| `dental_charting` | Dental Charting | clinical |
| `clinical_notes` | Clinical Notes | clinical |
| `treatment_plans` | Treatment Plans | clinical |
| `prescriptions` | Prescriptions | clinical |
| `xray_uploads` | X-Ray Uploads | clinical |
| `post_op` | Post-Op Instructions | clinical |
| `billing` | Billing | billing |
| `insurance` | Insurance | billing |
| `financial_reports` | Financial Reports | billing |

Three default packages are also seeded with their module assignments via `package_modules`:
- **Starter** — booking_portal, reminders (2 modules)
- **Professional** — all except insurance, financial_reports (11 modules)
- **Premium** — all 13 modules

The seed script inserts into `modules`, then `packages`, then `package_modules` join rows. This is idempotent — skips existing records.

---

## 4. First-Run Setup

When the app starts and the `super_admins` table is empty, every route under `/admin` redirects to `/admin/setup`.

### Setup Page (`/admin/setup`)

Single page with a clean card, centered on screen:

- DentoD logo/wordmark at top
- Heading: "Create your admin account"
- Fields: Name, Email, Password, Confirm Password
- "Create Account" button
- After creation: auto-login and redirect to `/admin/dashboard`
- This page is ONLY accessible when zero super admins exist. After the first admin is created, it returns 404.

Validation:
- Email must be valid format
- Password minimum 8 characters
- Confirm must match
- All fields required

---

## 5. Super Admin Auth

### Login Page (`/admin/login`)

- Clean centered card on subtle gray background
- DentoD logo/wordmark at top
- Email + Password fields (shadcn Input + Label)
- "Sign in" button with loading spinner on submit
- Inline error message below form on failure (red text, field borders turn red)
- "Powered by DentoD" subtle footer text

### Auth Flow

- NextAuth.js v5 with Credentials provider
- Super admin subdomain (`app.dentod.com` / `app.lvh.me`) detected by middleware
- JWT strategy — session contains `{ id, email, name, role: 'super_admin' }`
- Protected: all `/admin/*` routes (except `/admin/login` and `/admin/setup`) require authenticated super admin
- Middleware rewrites super admin subdomain requests to `/admin/` path prefix (so tenant routes don't conflict)

---

## 6. Admin Layout

### Sidebar (always visible on desktop)

Light background, soft shadows (option C from brainstorm). Structure:

```
┌─────────────────────┐
│  DentoD (logo)      │
│                     │
│  Dashboard     [ic] │  ← active: indigo bg tint
│  Tenants       [ic] │
│  Packages      [ic] │
│  Modules       [ic] │
│  Settings      [ic] │
│                     │
│  ─────────────────  │
│  [ZO] Zohaib        │
│  zo@dentod.com      │
│  Sign out           │
└─────────────────────┘
```

- Width: 240px
- Active item: `bg-indigo-50 text-indigo-600` with left border accent
- Hover: subtle background change
- Icons from lucide-react
- User section at bottom: avatar initials circle, name, email, sign out link
- On mobile (< 768px): sidebar hidden, hamburger in top bar opens it as a Sheet overlay

### Main Content Area

- Light gray background (`#fafafa`)
- Content cards use white background with `box-shadow: 0 1px 3px rgba(0,0,0,0.06)` (soft shadow, no borders)
- Consistent page structure: Page title + description + action button at top, content below
- Max-width container for readability

---

## 7. Dashboard (`/admin/dashboard`)

### Stat Cards Row (3 cards)

| Card | Value | Context Line |
|---|---|---|
| Total Tenants | count | "+N this month" |
| Active Tenants | count | "X% of total" |
| Packages | count | lists names |

Cards: white bg, soft shadow, rounded-xl. Large number, small label above, context line below in muted text.

### Recent Tenants Table

Below stats. White card with soft shadow. Shows last 5 tenants created:
- Columns: Tenant (avatar initials + name), Subdomain, Package (badge), Status (badge), Created
- Each row clickable → goes to tenant detail
- "View all" link → goes to tenants page

### Quick Actions

Small section with shortcut buttons:
- "New Tenant" → tenant creation wizard
- "New Package" → package form

---

## 8. Modules Management (`/admin/modules`)

### List View

Data table showing all modules:
- Columns: Name, Key, Category (badge), Description, Actions
- Categories rendered as colored badges (core=blue, clinical=green, billing=amber)
- Actions: Edit (pencil icon)
- "Add Module" button in page header

### Add/Edit Module Form

Modal dialog (shadcn Dialog):
- Fields: Key (slug, lowercase+underscores), Name, Description, Icon (dropdown of lucide icons or text input), Category (select: core/clinical/billing), Sort Order
- Key is immutable after creation (used as foreign key)
- Save + Cancel buttons

This allows Zo to add new modules to the system without touching code. The code-side module folder still needs to be created by a developer, but the module becomes assignable to packages immediately.

---

## 9. Package Management (`/admin/packages`)

### List View

Data table:
- Columns: Name, Modules (count + "N modules" text), Tenants (count of tenants using this package), Actions
- Actions: Edit, Delete (only if no tenants assigned)
- "Create Package" button in page header
- Empty state: illustration + "No packages yet" + "Create your first package" button

### Create/Edit Package Page

`/admin/packages/new` and `/admin/packages/[id]/edit`

Two sections in one page:

**Section 1: Package Details**
- Name (text input)
- Description (text input, optional)

**Section 2: Module Selection**
Toggle switches layout (option C from brainstorm):
- Modules fetched from `modules` table (NOT hardcoded)
- Grouped by category (Core, Clinical, Billing)
- Each row: module name, description, toggle switch
- Enabled toggles: indigo color
- Category headers: small uppercase text with subtle separator
- Counter at bottom: "X of Y modules selected"

**Actions:**
- "Save Package" button (primary)
- "Cancel" link
- Toast notification on save: "Package created" / "Package updated"

### Deleting a Package

- Only allowed if zero tenants are assigned to it
- Confirmation dialog: "Delete package {name}? This cannot be undone."
- If tenants exist: button disabled with tooltip "Reassign X tenants before deleting"

---

## 10. Tenant Management (`/admin/tenants`)

### List View

Data table with search and filters:
- Search bar: searches by name and subdomain
- Filter dropdown: by package, by status (active/inactive/all)
- Columns: Tenant (avatar initials + name), Subdomain (as `subdomain.domain`), Package (badge), Status (green/red badge), Created
- Row click → tenant detail page
- "New Tenant" button in page header
- Empty state when no tenants exist

### Tenant Creation Wizard (`/admin/tenants/new`)

3-step wizard with step indicator at top:

**Step 1: Basics**
- Clinic name (text input)
- Subdomain (text input with live preview: `{value}.dentod.com`)
  - Real-time uniqueness check (debounced server query)
  - Validation: lowercase, alphanumeric + hyphens only
- Admin email (for the clinic admin user)
- Admin password (with show/hide toggle)
- "Next" button (disabled until valid)

**Step 2: Package**
- Radio card selection of available packages
- Each card shows: package name, module count, list of included module names
- Pre-selects the most popular package (most tenants)
- "Back" and "Next" buttons

**Step 3: Branding**
- Logo upload (drag & drop area or click to browse)
  - Preview after upload
  - Saved to `/public/tenants/{subdomain}/logo.png`
- Primary color (hex input with color preview swatch)
- Secondary color (hex input with color preview swatch)
- Default mode: toggle between Light / Dark
- Live preview card showing how the clinic's branding will look (logo + colors applied)
- "Back" and "Create Tenant" buttons

**On Submit:**
Server Action performs all provisioning:
1. Validate all inputs
2. Create tenant record in `public.tenants`
3. Create PostgreSQL schema `tenant_{id}`
4. Execute tenant DDL template (all 19 tables)
5. Create clinic admin user with bcrypt-hashed password
6. Save logo file to `/public/tenants/{subdomain}/`
7. Show success state: "Clinic created!" with login URL and credentials summary
8. Toast notification

**Error handling:**
- If any step fails, roll back (drop schema, delete tenant record)
- Show specific error message (not generic 500)
- User can retry without losing form data

### Tenant Detail/Edit Page (`/admin/tenants/[id]`)

Tabbed layout:

**Tab 1: Overview**
- Tenant info card: name, subdomain (as link), package, status, created date
- Quick stats: total users, total patients, total appointments (queried from tenant schema)
- Branding preview (logo + colors applied to a mini card)

**Tab 2: Settings**
Editable form with all tenant settings:
- Clinic name
- Subdomain (readonly — can't change after creation)
- Package (dropdown — changing triggers immediate effect + cache bust)
- Primary color + Secondary color (with swatches)
- Default mode (light/dark toggle)
- Multi-doctor toggle
- Booking flow (doctor_first / single_page radio)
- Reminder hours before (number input)
- Logo (upload to replace, with current preview)
- "Save Changes" button + toast

**Tab 3: Danger Zone**
- Deactivate/Activate toggle with confirmation dialog
  - Deactivate: "Deactivating will prevent all staff and patients from accessing this clinic. Continue?"
  - Activate: immediate, no confirmation needed
- Delete tenant (red button)
  - Double confirmation: type the clinic name to confirm
  - Drops the PostgreSQL schema and deletes tenant record
  - Irreversible

---

## 11. Data Model (Phase 1)

### `public` schema — Prisma managed

```prisma
model SuperAdmin {
  id           String   @id @default(cuid())
  email        String   @unique
  name         String
  passwordHash String   @map("password_hash")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")
  @@map("super_admins")
  @@schema("public")
}

model Module {
  id          String   @id @default(cuid())
  key         String   @unique
  name        String
  description String
  icon        String?
  category    String
  sortOrder   Int      @default(0) @map("sort_order")
  createdAt   DateTime @default(now()) @map("created_at")
  packages    PackageModule[]
  @@map("modules")
  @@schema("public")
}

model Package {
  id          String   @id @default(cuid())
  name        String   @unique
  description String?
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")
  modules     PackageModule[]
  tenants     Tenant[]
  @@map("packages")
  @@schema("public")
}

model PackageModule {
  packageId String  @map("package_id")
  moduleKey String  @map("module_key")
  package   Package @relation(fields: [packageId], references: [id], onDelete: Cascade)
  module    Module  @relation(fields: [moduleKey], references: [key], onDelete: Cascade)
  @@id([packageId, moduleKey])
  @@map("package_modules")
  @@schema("public")
}

model Tenant {
  id                  String   @id @default(cuid())
  name                String
  subdomain           String   @unique
  logoUrl             String?  @map("logo_url")
  primaryColor        String   @default("#6366f1") @map("primary_color")
  secondaryColor      String   @default("#10b981") @map("secondary_color")
  defaultMode         String   @default("light") @map("default_mode")
  isMultiDoctor       Boolean  @default(false) @map("is_multi_doctor")
  bookingFlow         String   @default("doctor_first") @map("booking_flow")
  reminderHoursBefore Int      @default(48) @map("reminder_hours_before")
  active              Boolean  @default(true)
  packageId           String   @map("package_id")
  package             Package  @relation(fields: [packageId], references: [id])
  createdAt           DateTime @default(now()) @map("created_at")
  updatedAt           DateTime @updatedAt @map("updated_at")
  @@map("tenants")
  @@schema("public")
}
```

### Tenant schema DDL (raw SQL template)

Same 19 tables as main spec. Applied via `scripts/provision-tenant.ts` (called from Server Action, not CLI). Template uses `{SCHEMA}` placeholder replaced at runtime.

---

## 12. Middleware Architecture

### Subdomain Resolution

Same approach as main spec:
1. Read `Host` header → extract subdomain
2. Super admin subdomain (`app`) → rewrite to `/admin/` prefix, pass through `/admin/login` and `/admin/setup`
3. Tenant subdomain → resolve tenant from DB (60s TTL cache), inject headers
4. Unknown subdomain → 404

### Injected Headers (for tenant requests)

```
x-tenant-id
x-tenant-schema
x-tenant-name
x-tenant-primary
x-tenant-secondary
x-tenant-mode
x-tenant-logo
x-tenant-modules          -- comma-separated module keys from package_modules join
x-tenant-multi-doctor
x-tenant-booking-flow
```

`x-tenant-modules` replaces the old `x-tenant-features`. Resolved by joining `tenants → packages → package_modules → modules`.

### Runtime

`export const runtime = 'nodejs'` — required for Prisma in middleware.

---

## 13. File Storage

### Tenant Assets

```
/public/tenants/{subdomain}/
  logo.png              -- clinic logo
  (future: other assets)
```

- Upload handled by Server Action using Node.js `fs.writeFile`
- Directory created on tenant provisioning
- Files served statically by Next.js from `/public/`
- Logo URL stored in DB as `/tenants/{subdomain}/logo.png`

---

## 14. UI Design System

### Visual Language

- **Backgrounds:** Page bg `#fafafa`, cards white with `shadow-sm` (soft shadow, no borders)
- **Border radius:** `rounded-xl` for cards, `rounded-lg` for inputs/buttons
- **Typography:** System font stack via Geist. Page titles 20px semibold, section titles 14px semibold
- **Colors:** Indigo-600 primary (`#6366f1`), Emerald-500 for success, Red-500 for danger, Amber-500 for warning
- **Spacing:** Consistent 16/24px padding in cards, 24px gap between sections
- **Transitions:** 150ms ease for hovers, 200ms for toggles

### Required shadcn Components

Install during project setup:
- Layout: `sidebar`, `sheet`, `scroll-area`, `separator`
- Forms: `input`, `label`, `select`, `switch`, `checkbox`, `radio-group`, `textarea`
- Feedback: `dialog`, `alert-dialog`, `toast` (sonner), `badge`, `skeleton`
- Data: `table`, `tabs`, `card`
- Navigation: `dropdown-menu`, `tooltip`, `avatar`, `button`
- Upload: custom drag-drop component (no shadcn equivalent)

### Reusable Components to Build

- `PageHeader` — title + description + optional action button
- `StatCard` — metric card (label, value, context line, optional icon)
- `DataTable` — sortable table with loading skeleton, empty state, optional search
- `EmptyState` — icon + title + description + action button
- `ConfirmDialog` — wraps AlertDialog with title, description, confirm/cancel
- `StepIndicator` — horizontal steps with current/completed/pending states
- `ColorPicker` — hex input + color swatch preview
- `LogoUpload` — drag-drop zone with preview

---

## 15. Key Constraints

- **No CLI provisioning** — everything through admin UI
- **No hardcoded module list** — modules table is truth, code reads from DB
- **Production-quality UI** — every page must look like a real SaaS product
- **Loading states everywhere** — skeletons while data loads, spinners on buttons
- **Error handling everywhere** — toast notifications, inline errors, rollback on failure
- **Responsive** — works on mobile (sidebar collapses to hamburger)
- **Local files only** — no Cloudinary, no external storage for Phase 1
- **Prisma 7** — uses adapter-pg pattern, custom output, prisma.config.ts for URL

---

## 16. Out of Scope (Phase 1)

- Tenant-side UI (login, dashboard, calendar, booking) — Phase 2
- Patient portal — later phase
- Clinical tools (dental chart, treatment plans) — later phase
- Billing & invoicing — later phase
- Email notifications — later phase
- Super admin impersonation — later phase
- Super admin settings page — later phase (placeholder nav item only)
