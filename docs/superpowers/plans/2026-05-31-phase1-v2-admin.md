# Phase 1 v2 -- Super Admin Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete Super Admin platform from scratch -- first-run setup, auth, dashboard, module management, package management, tenant provisioning with schema-per-tenant isolation, and tenant detail/edit pages -- all with production-quality UI.

**Architecture:** Next.js App Router monolith with PostgreSQL schema-per-tenant isolation. The `public` schema (Prisma-managed) holds super_admins, modules, packages, package_modules, and tenants tables. Each tenant gets a `tenant_{id}` schema with 19 tables created via raw SQL DDL. Middleware resolves subdomains, caches tenant lookups for 60s, and rewrites `app.*` requests to the `/admin/` path prefix.

**Tech Stack:** Next.js (latest stable, App Router), TypeScript strict, PostgreSQL, Prisma 7 with @prisma/adapter-pg, NextAuth v5 beta (JWT + Credentials), Tailwind CSS v4 (@theme in CSS), shadcn/ui, lucide-react, Zod, sonner, bcryptjs

---

## Task 1: Project Initialization, Prisma Schema & Seed Script

### 1.1 Create Next.js project

- [ ] Run `create-next-app` with TypeScript, Tailwind CSS, App Router, src/ directory, and import alias `@/`

```bash
cd /Users/mac/workflow/clients/zo/dentod
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
```

### 1.2 Install all dependencies

- [ ] Install production dependencies

```bash
cd /Users/mac/workflow/clients/zo/dentod
npm install prisma @prisma/client @prisma/adapter-pg pg next-auth@beta @auth/prisma-adapter bcryptjs zod sonner lucide-react class-variance-authority clsx tailwind-merge
npm install -D @types/pg @types/bcryptjs
```

### 1.3 Read Next.js docs from node_modules

- [ ] Before writing ANY code, read the relevant guides from `node_modules/next/dist/docs/` to understand current API conventions. This is critical because the installed version may have breaking changes from training data. Read at minimum the middleware guide and app router conventions.

### 1.4 Create `prisma.config.ts`

- [ ] Write file: `prisma.config.ts`

```ts
import path from 'node:path'
import { defineConfig } from 'prisma/config'

export default defineConfig({
  earlyAccess: true,
  schema: path.join(__dirname, 'prisma/schema.prisma'),
})
```

### 1.5 Create Prisma schema

- [ ] Write file: `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model SuperAdmin {
  id           String   @id @default(cuid())
  email        String   @unique
  name         String
  passwordHash String   @map("password_hash")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")
  @@map("super_admins")
}

model Module {
  id          String          @id @default(cuid())
  key         String          @unique
  name        String
  description String
  icon        String?
  category    String
  sortOrder   Int             @default(0) @map("sort_order")
  createdAt   DateTime        @default(now()) @map("created_at")
  packages    PackageModule[]
  @@map("modules")
}

model Package {
  id          String          @id @default(cuid())
  name        String          @unique
  description String?
  createdAt   DateTime        @default(now()) @map("created_at")
  updatedAt   DateTime        @updatedAt @map("updated_at")
  modules     PackageModule[]
  tenants     Tenant[]
  @@map("packages")
}

model PackageModule {
  packageId String  @map("package_id")
  moduleKey String  @map("module_key")
  package   Package @relation(fields: [packageId], references: [id], onDelete: Cascade)
  module    Module  @relation(fields: [moduleKey], references: [key], onDelete: Cascade)
  @@id([packageId, moduleKey])
  @@map("package_modules")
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
}
```

### 1.6 Generate Prisma client and push schema

- [ ] Run Prisma commands

```bash
cd /Users/mac/workflow/clients/zo/dentod
npx prisma generate
npx prisma db push
```

### 1.7 Create Prisma client singleton

- [ ] Write file: `src/lib/db.ts`

```ts
import { PrismaClient } from '@/generated/prisma'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma || new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

### 1.8 Create seed script

- [ ] Write file: `prisma/seed.ts`

This script seeds 13 modules, 3 packages (Starter, Professional, Premium), and their package_module join rows. It must be idempotent (use `upsert` / skip existing). The module data matches section 3.4 of the spec exactly:

| Key | Name | Category | Icon | Sort |
|---|---|---|---|---|
| booking_portal | Booking Portal | core | calendar | 0 |
| reminders | Reminders | core | bell | 1 |
| patient_portal | Patient Portal | core | user | 2 |
| multi_doctor | Multi-Doctor | core | users | 3 |
| dental_charting | Dental Charting | clinical | scan | 4 |
| clinical_notes | Clinical Notes | clinical | file-text | 5 |
| treatment_plans | Treatment Plans | clinical | clipboard-list | 6 |
| prescriptions | Prescriptions | clinical | pill | 7 |
| xray_uploads | X-Ray Uploads | clinical | image | 8 |
| post_op | Post-Op Instructions | clinical | heart-pulse | 9 |
| billing | Billing | billing | credit-card | 10 |
| insurance | Insurance | billing | shield | 11 |
| financial_reports | Financial Reports | billing | bar-chart-3 | 12 |

Package module assignments:
- Starter: booking_portal, reminders
- Professional: all except insurance, financial_reports (11 modules)
- Premium: all 13 modules

- [ ] Add seed script config to `package.json`:

```json
"prisma": {
  "seed": "npx tsx prisma/seed.ts"
}
```

- [ ] Run the seed: `npx prisma db seed`

### 1.9 Create tenant DDL template

- [ ] Write file: `src/lib/tenant-ddl.ts`

This exports a function `getTenantDDL(schema: string): string` that returns the full SQL to create 19 tables in the given schema. The function replaces `{SCHEMA}` placeholder with the actual schema name.

Tables (from main spec section 15):
1. users
2. patients
3. intake_forms
4. appointments
5. services
6. working_hours
7. dental_charts
8. tooth_conditions
9. treatment_plans
10. treatment_sessions
11. clinical_notes
12. prescriptions
13. xrays
14. post_op_instructions
15. post_op_templates
16. invoices
17. invoice_items
18. payments
19. reminders

Important notes from lessons learned:
- Use `$$` dollar-quoted blocks for trigger functions
- `clinical_notes` does NOT have `patient_id` (only appointment_id, doctor_id)
- Include proper foreign keys, indexes, and default values
- Include `created_at` timestamps with `DEFAULT NOW()` on all tables

- [ ] Write file: `src/lib/sql-splitter.ts`

Utility to split a multi-statement SQL string into individual statements, handling `$$` dollar-quoted blocks correctly so trigger function bodies are not split mid-statement.

### 1.10 Configure globals.css with @theme

- [ ] Write file: `src/app/globals.css`

```css
@import "tailwindcss";

@theme {
  --color-primary: #6366f1;
  --color-primary-foreground: #ffffff;
  --color-secondary: #10b981;
  --color-secondary-foreground: #ffffff;
  --color-destructive: #ef4444;
  --color-destructive-foreground: #ffffff;
  --color-muted: #f1f5f9;
  --color-muted-foreground: #64748b;
  --color-accent: #f1f5f9;
  --color-accent-foreground: #0f172a;
  --color-card: #ffffff;
  --color-card-foreground: #0f172a;
  --color-popover: #ffffff;
  --color-popover-foreground: #0f172a;
  --color-border: #e2e8f0;
  --color-input: #e2e8f0;
  --color-ring: #6366f1;
  --color-background: #fafafa;
  --color-foreground: #0f172a;
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
}
```

### 1.11 Create cn utility

- [ ] Write file: `src/lib/utils.ts`

```ts
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

### 1.12 Verify build

- [ ] Run `npm run build` to confirm the project compiles with no errors
- [ ] Commit: `feat: project init with Prisma schema, seed, tenant DDL, and Tailwind v4 theme`

---

## Task 2: Shadcn Components + Design System

### 2.1 Initialize shadcn/ui

- [ ] Run `npx shadcn@latest init` -- select New York style, CSS variables, and confirm the configuration. If it asks about tailwind config, select CSS-only (no tailwind.config.ts).

### 2.2 Install all required shadcn components

- [ ] Install components in batches:

```bash
cd /Users/mac/workflow/clients/zo/dentod
npx shadcn@latest add button input label select switch checkbox radio-group textarea
npx shadcn@latest add card table tabs badge skeleton avatar separator scroll-area
npx shadcn@latest add dialog alert-dialog dropdown-menu tooltip sheet sonner
npx shadcn@latest add sidebar
```

### 2.3 Build PageHeader component

- [ ] Write file: `src/components/page-header.tsx`

Props: `title: string`, `description?: string`, `action?: ReactNode`

Layout: flexbox row with title+description on left, optional action button on right. Title is 20px semibold, description is muted text below.

### 2.4 Build StatCard component

- [ ] Write file: `src/components/stat-card.tsx`

Props: `label: string`, `value: string | number`, `context?: string`, `icon?: LucideIcon`

Layout: white card with shadow-sm, rounded-xl. Large number value (text-3xl font-bold), small label above (text-sm text-muted-foreground uppercase), context line below in muted text. Optional icon top-right.

### 2.5 Build DataTable component

- [ ] Write file: `src/components/data-table.tsx`

Props: `columns: Column[]`, `data: T[]`, `searchKey?: string`, `searchPlaceholder?: string`, `emptyState?: ReactNode`, `onRowClick?: (row: T) => void`, `isLoading?: boolean`

Features:
- Wraps shadcn Table
- Optional search input at top that filters by `searchKey`
- Loading state shows Skeleton rows (5 rows matching column count)
- Empty state renders custom component or default EmptyState
- Row click handler with cursor-pointer hover styling
- Column definition: `{ key: string, header: string, render?: (row: T) => ReactNode, className?: string }`

### 2.6 Build EmptyState component

- [ ] Write file: `src/components/empty-state.tsx`

Props: `icon?: LucideIcon`, `title: string`, `description?: string`, `action?: ReactNode`

Layout: centered flexbox, icon in a muted circle (48px), title below (text-lg font-medium), description (text-muted-foreground), action button below.

### 2.7 Build ConfirmDialog component

- [ ] Write file: `src/components/confirm-dialog.tsx`

Props: `open: boolean`, `onOpenChange: (open: boolean) => void`, `title: string`, `description: string`, `confirmText?: string`, `cancelText?: string`, `onConfirm: () => void`, `variant?: 'default' | 'destructive'`, `loading?: boolean`, `requireConfirmation?: string` (if provided, user must type this string to enable confirm button)

Wraps AlertDialog. Destructive variant uses red confirm button. Loading state disables buttons and shows spinner on confirm.

### 2.8 Build StepIndicator component

- [ ] Write file: `src/components/step-indicator.tsx`

Props: `steps: { label: string }[]`, `currentStep: number`

Layout: horizontal flex with circles (numbered) connected by lines. States: completed (indigo bg, checkmark), current (indigo border, filled), pending (gray border, empty). Labels below each circle. Responsive: on mobile, labels hidden, circles smaller.

### 2.9 Build ColorPicker component

- [ ] Write file: `src/components/color-picker.tsx`

Props: `value: string`, `onChange: (value: string) => void`, `label?: string`

Layout: text input (accepts hex like #6366f1) with a 24px color swatch square next to it showing the current color. Input validates hex format. Swatch has rounded corners and border.

### 2.10 Build LogoUpload component

- [ ] Write file: `src/components/logo-upload.tsx`

Props: `value: File | string | null`, `onChange: (file: File | null) => void`, `currentUrl?: string`

Layout: dashed border drop zone (160x160px). Shows "Drop logo here or click to browse" text with an Upload icon. When a file is selected or currentUrl provided, shows the image preview inside the zone with a remove button overlay. Supports drag-and-drop and click-to-browse via hidden file input. Accepts image/* only.

### 2.11 Verify build

- [ ] Run `npm run build` to confirm all components compile
- [ ] Commit: `feat: shadcn components and reusable design system components`

---

## Task 3: Auth System

### 3.1 Create auth types

- [ ] Write file: `src/lib/auth-types.ts`

```ts
import { type DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: 'super_admin'
    } & DefaultSession['user']
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    role: 'super_admin'
  }
}
```

### 3.2 Create NextAuth configuration

- [ ] Write file: `src/lib/auth.ts`

Configuration:
- Credentials provider that queries `super_admins` table
- Validates email + password with bcrypt.compare
- JWT strategy
- Session callback adds `id`, `role: 'super_admin'` to session
- JWT callback adds `id`, `role` to token
- Pages: signIn = '/admin/login'
- Export `auth`, `signIn`, `signOut`, `handlers` from NextAuth

### 3.3 Create auth API route

- [ ] Write file: `src/app/api/auth/[...nextauth]/route.ts`

Exports `GET` and `POST` from the handlers in `src/lib/auth.ts`.

### 3.4 Create first-run check utility

- [ ] Write file: `src/lib/first-run.ts`

```ts
import { prisma } from '@/lib/db'

export async function isFirstRun(): Promise<boolean> {
  const count = await prisma.superAdmin.count()
  return count === 0
}
```

### 3.5 Create setup page

- [ ] Write file: `src/app/admin/setup/page.tsx`

Server component that:
1. Checks `isFirstRun()` -- if false, redirect to `/admin/dashboard` (or return notFound)
2. Renders the SetupForm client component

- [ ] Write file: `src/app/admin/setup/setup-form.tsx`

`'use client'` component with:
- Centered card on gray background, max-width 420px
- DentoD wordmark/heading at top
- Heading: "Create your admin account"
- Fields: Name, Email, Password, Confirm Password (all shadcn Input + Label)
- Zod validation: email format, password min 8 chars, confirm match, all required
- Inline field errors shown below each input in red
- "Create Account" button with loading spinner
- On submit: calls server action `createSuperAdmin`
- On success: auto-login via signIn() and redirect to `/admin/dashboard`

- [ ] Write file: `src/app/admin/setup/actions.ts`

`'use server'` action `createSuperAdmin(data: FormData)`:
1. Parse and validate with Zod
2. Check that no super admin exists (double-check)
3. Hash password with bcryptjs (10 rounds)
4. Create super_admin record
5. Return `{ success: true }` or `{ error: string }`

### 3.6 Create login page

- [ ] Write file: `src/app/admin/login/page.tsx`

Server component -- if already authenticated, redirect to `/admin/dashboard`.

- [ ] Write file: `src/app/admin/login/login-form.tsx`

`'use client'` component with:
- Centered card on `bg-gray-50` background, max-width 400px
- DentoD wordmark at top
- Email + Password fields (shadcn Input + Label)
- "Sign in" button with loading spinner on submit
- On failure: inline error message below form (red text, field borders turn red via state)
- "Powered by DentoD" subtle footer text in muted color
- Uses `signIn('credentials', { ... })` from next-auth/react

### 3.7 Verify build

- [ ] Run `npm run build` to confirm auth compiles
- [ ] Commit: `feat: auth system with NextAuth v5, first-run setup, and login pages`

---

## Task 4: Middleware

### 4.1 Create middleware

- [ ] Write file: `src/middleware.ts`

```ts
export const runtime = 'nodejs'
```

Middleware logic:
1. Read `Host` header, extract subdomain relative to `NEXT_PUBLIC_ROOT_DOMAIN`
2. Handle static files, `_next`, and API routes appropriately

**Super Admin subdomain (`app` or no subdomain on localhost):**
- Rewrite all requests to `/admin/` path prefix
- Allow `/admin/login` and `/admin/setup` without auth
- For all other `/admin/*` routes, check for valid session
- If no session, redirect to `/admin/login`
- If session exists but `isFirstRun()`, redirect to `/admin/setup`

**Tenant subdomain:**
- Look up tenant in DB with 60s TTL cache (use a Map with timestamp)
- If tenant not found or inactive, return 404
- Inject headers: `x-tenant-id`, `x-tenant-schema`, `x-tenant-name`, `x-tenant-primary`, `x-tenant-secondary`, `x-tenant-mode`, `x-tenant-logo`, `x-tenant-modules`, `x-tenant-multi-doctor`, `x-tenant-booking-flow`
- `x-tenant-modules`: resolved by joining tenants -> packages -> package_modules, comma-separated keys
- `x-tenant-schema`: `tenant_{tenant.id}`

**Unknown subdomain:** return 404

Cache implementation:
- Simple in-memory Map: `subdomain -> { tenant, modules, timestamp }`
- If entry exists and `Date.now() - timestamp < 60000`, use cached
- Otherwise query DB and update cache

Matcher config -- must NOT exclude `/api/auth`:
```ts
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
```

### 4.2 Create tenant header reader utility

- [ ] Write file: `src/lib/tenant-headers.ts`

Server-side utility that reads tenant info from request headers:

```ts
import { headers } from 'next/headers'

export async function getTenantFromHeaders() {
  const h = await headers()
  return {
    id: h.get('x-tenant-id'),
    schema: h.get('x-tenant-schema'),
    name: h.get('x-tenant-name'),
    primaryColor: h.get('x-tenant-primary'),
    secondaryColor: h.get('x-tenant-secondary'),
    mode: h.get('x-tenant-mode'),
    logo: h.get('x-tenant-logo'),
    modules: h.get('x-tenant-modules')?.split(',').filter(Boolean) ?? [],
    multiDoctor: h.get('x-tenant-multi-doctor') === 'true',
    bookingFlow: h.get('x-tenant-booking-flow'),
  }
}
```

### 4.3 Verify build

- [ ] Run `npm run build` to confirm middleware compiles
- [ ] Test locally: access `app.lvh.me:3000` should redirect to login, unknown subdomain should 404
- [ ] Commit: `feat: middleware with subdomain resolution, tenant caching, and header injection`

---

## Task 5: Admin Layout

### 5.1 Create admin layout

- [ ] Write file: `src/app/admin/layout.tsx`

Server component that:
1. Checks auth session -- if not authenticated AND path is not `/admin/login` or `/admin/setup`, redirect to `/admin/login`
2. Checks `isFirstRun()` -- if true AND path is not `/admin/setup`, redirect to `/admin/setup`
3. For `/admin/login` and `/admin/setup` routes, render children without sidebar (just `{children}`)
4. For all other routes, render the AdminShell with sidebar + main content area

### 5.2 Create AdminShell component

- [ ] Write file: `src/components/admin/admin-shell.tsx`

`'use client'` component.

Props: `user: { name: string, email: string }`, `children: ReactNode`

Layout:
- Sidebar (240px) on left, main content area on right
- Sidebar has light background (`bg-white`), soft shadow on the right edge
- Main content area has `bg-[#fafafa]` background, scrollable, padded

**Sidebar content:**
- Top: "DentoD" wordmark (text-xl font-bold, indigo-600 color)
- Nav items with icons (lucide-react):
  - Dashboard (LayoutDashboard icon) -> `/admin/dashboard`
  - Tenants (Building2 icon) -> `/admin/tenants`
  - Packages (Package icon) -> `/admin/packages`
  - Modules (Puzzle icon) -> `/admin/modules`
  - Settings (Settings icon) -> `/admin/settings` (placeholder, shows "Coming soon")
- Active item: `bg-indigo-50 text-indigo-600` with `border-l-2 border-indigo-600`
- Hover: `bg-gray-50`
- Uses `usePathname()` to determine active item

**User section at bottom:**
- Separator line
- Avatar circle with initials (first letter of first + last name, bg-indigo-100 text-indigo-600)
- Name (font-medium) and email (text-sm text-muted-foreground)
- "Sign out" link that calls `signOut()` from next-auth/react

**Mobile responsive (< 768px):**
- Sidebar hidden
- Top bar with hamburger icon (Menu) and "DentoD" wordmark
- Hamburger opens sidebar as Sheet overlay (slides from left)
- Sheet closes on nav item click

### 5.3 Create settings placeholder page

- [ ] Write file: `src/app/admin/settings/page.tsx`

Simple page with PageHeader "Settings" and an EmptyState: "Coming soon" with a Settings icon. This is a placeholder per spec section 16.

### 5.4 Verify build

- [ ] Run `npm run build`
- [ ] Test: login as super admin, verify sidebar renders, nav works, mobile responsive
- [ ] Commit: `feat: admin layout with sidebar, mobile responsive, and auth guards`

---

## Task 6: Dashboard

### 6.1 Create dashboard page

- [ ] Write file: `src/app/admin/dashboard/page.tsx`

Server component that fetches:
1. Total tenant count
2. Active tenant count
3. Package count + package names
4. Tenants created this month (count)
5. Last 5 tenants created (with package relation included)

Renders:
- PageHeader: "Dashboard", description "Overview of your platform"
- StatCards row (3 cards in a responsive grid: 1 col mobile, 3 cols desktop)
  - Total Tenants: value = count, context = "+N this month"
  - Active Tenants: value = active count, context = "X% of total" (handle 0 tenants gracefully)
  - Packages: value = count, context = comma-separated package names
- Recent Tenants section
- Quick Actions section

### 6.2 Create RecentTenantsTable component

- [ ] Write file: `src/components/admin/recent-tenants-table.tsx`

`'use client'` component.

Props: `tenants: TenantWithPackage[]`

Renders a white card (shadow-sm, rounded-xl) with:
- Header: "Recent Tenants" + "View all" link (-> `/admin/tenants`)
- Table columns:
  - Tenant: avatar initials circle (bg-indigo-100) + name
  - Subdomain: displayed as `{subdomain}.{rootDomain}`
  - Package: shadcn Badge
  - Status: green Badge "Active" or red Badge "Inactive"
  - Created: relative date (e.g. "2 days ago") -- use a simple `formatDistanceToNow` implementation or inline
- Each row clickable -> `/admin/tenants/{id}`
- Empty state: "No tenants yet" with link to create

### 6.3 Create QuickActions component

- [ ] Write file: `src/components/admin/quick-actions.tsx`

Two buttons in a flex row:
- "New Tenant" (primary button, Plus icon) -> `/admin/tenants/new`
- "New Package" (outline button, Plus icon) -> `/admin/packages/new`

### 6.4 Verify build

- [ ] Run `npm run build`
- [ ] Test: dashboard renders with zero data (empty states), stats show 0 correctly
- [ ] Commit: `feat: admin dashboard with stats, recent tenants, and quick actions`

---

## Task 7: Modules Management

### 7.1 Create modules list page

- [ ] Write file: `src/app/admin/modules/page.tsx`

Server component that fetches all modules ordered by sortOrder. Passes data to client component.

- [ ] Write file: `src/app/admin/modules/modules-client.tsx`

`'use client'` component.

Renders:
- PageHeader: "Modules", description "Manage available feature modules", action = "Add Module" button
- DataTable with columns:
  - Name (font-medium)
  - Key (monospace, text-sm, muted)
  - Category: Badge with color by category (core=blue/`bg-blue-100 text-blue-700`, clinical=green/`bg-green-100 text-green-700`, billing=amber/`bg-amber-100 text-amber-700`)
  - Description (truncated to ~60 chars with title tooltip)
  - Actions: Edit button (Pencil icon)
- "Add Module" button opens the ModuleDialog in create mode
- Edit button opens the ModuleDialog in edit mode, pre-filled

### 7.2 Create ModuleDialog component

- [ ] Write file: `src/components/admin/module-dialog.tsx`

`'use client'` component using shadcn Dialog.

Props: `open: boolean`, `onOpenChange`, `module?: Module` (if editing), `onSuccess: () => void`

Fields:
- Key: text input, lowercase + underscores only, validated with regex `/^[a-z][a-z0-9_]*$/`. **Disabled when editing** (immutable after creation).
- Name: text input, required
- Description: textarea, required
- Icon: text input for lucide icon name (e.g. "calendar"), optional
- Category: Select with options: core, clinical, billing
- Sort Order: number input, default 0

Validation with Zod. Submit calls server action. Loading state on submit button. Error display.

### 7.3 Create module server actions

- [ ] Write file: `src/app/admin/modules/actions.ts`

`'use server'` actions:

**`createModule(formData: FormData)`**
1. Validate with Zod
2. Check key uniqueness
3. Create module record
4. Return `{ success: true }` or `{ error: string }`
5. `revalidatePath('/admin/modules')`

**`updateModule(id: string, formData: FormData)`**
1. Validate with Zod (key not changeable)
2. Update module record
3. Return `{ success: true }` or `{ error: string }`
4. `revalidatePath('/admin/modules')`

### 7.4 Verify build

- [ ] Run `npm run build`
- [ ] Test: view seeded modules, add a new module, edit an existing module
- [ ] Commit: `feat: modules management with list, add, and edit`

---

## Task 8: Package Management

### 8.1 Create packages list page

- [ ] Write file: `src/app/admin/packages/page.tsx`

Server component that fetches all packages with:
- Module count (via `_count` on the `modules` relation)
- Tenant count (via `_count` on the `tenants` relation)

- [ ] Write file: `src/app/admin/packages/packages-client.tsx`

`'use client'` component.

Renders:
- PageHeader: "Packages", description "Define feature bundles for your tenants", action = "Create Package" button (links to `/admin/packages/new`)
- DataTable with columns:
  - Name (font-medium)
  - Modules: "N modules" text
  - Tenants: count (with link to tenants filtered by this package)
  - Actions: Edit button (links to `/admin/packages/{id}/edit`), Delete button (red, only enabled if tenant count is 0)
- Delete button with tenant count > 0: disabled, with Tooltip "Reassign N tenants before deleting"
- Delete button with tenant count = 0: opens ConfirmDialog
- Empty state: EmptyState with Package icon, "No packages yet", "Create your first package" button

### 8.2 Create package create/edit page

- [ ] Write file: `src/app/admin/packages/new/page.tsx`

Server component that fetches all modules grouped by category. Renders PackageForm in create mode.

- [ ] Write file: `src/app/admin/packages/[id]/edit/page.tsx`

Server component that fetches the package (with its modules) and all available modules. Renders PackageForm in edit mode with pre-filled data.

- [ ] Write file: `src/components/admin/package-form.tsx`

`'use client'` component.

Props: `modules: Module[]` (all available modules), `initialData?: { id, name, description, moduleKeys: string[] }`

Layout -- two sections in a single page:

**Section 1: Package Details** (white card, shadow-sm)
- Name: text input, required
- Description: text input, optional

**Section 2: Module Selection** (white card, shadow-sm)
- Heading: "Select Modules"
- Modules grouped by category with category headers (uppercase small text, separator below)
- Each module row: icon (if set), module name, description (muted), Switch toggle on right
- Enabled toggles use indigo color
- Counter at bottom: "X of Y modules selected"

**Actions footer:**
- "Save Package" / "Create Package" button (primary, with loading spinner)
- "Cancel" link (back to `/admin/packages`)

On submit: calls createPackage or updatePackage server action. Toast on success ("Package created" / "Package updated"). Redirect to `/admin/packages`.

### 8.3 Create package server actions

- [ ] Write file: `src/app/admin/packages/actions.ts`

`'use server'` actions:

**`createPackage(data: { name, description, moduleKeys: string[] })`**
1. Validate with Zod (name required, at least 1 module)
2. Check name uniqueness
3. Create package + package_modules in a transaction
4. `revalidatePath('/admin/packages')`
5. Return `{ success: true, id: string }`

**`updatePackage(id: string, data: { name, description, moduleKeys: string[] })`**
1. Validate
2. In transaction: update package, delete old package_modules, insert new ones
3. `revalidatePath('/admin/packages')`
4. Return `{ success: true }`

**`deletePackage(id: string)`**
1. Check no tenants are assigned
2. Delete package (cascades to package_modules)
3. `revalidatePath('/admin/packages')`
4. Return `{ success: true }` or `{ error: string }`

### 8.4 Verify build

- [ ] Run `npm run build`
- [ ] Test: view seeded packages, create new package with module toggles, edit existing, delete one with no tenants
- [ ] Commit: `feat: package management with create, edit, module toggles, and delete`

---

## Task 9: Tenant List & Creation Wizard

### 9.1 Create tenants list page

- [ ] Write file: `src/app/admin/tenants/page.tsx`

Server component that fetches tenants with package relation, and all packages (for filter dropdown). Passes to client.

- [ ] Write file: `src/app/admin/tenants/tenants-client.tsx`

`'use client'` component.

Renders:
- PageHeader: "Tenants", description "Manage your dental clinics", action = "New Tenant" button (links to `/admin/tenants/new`)
- Filter bar: search input (searches name + subdomain) + package filter dropdown (All / specific packages) + status filter (All / Active / Inactive)
- DataTable with columns:
  - Tenant: avatar initials circle + name
  - Subdomain: `{subdomain}.{rootDomain}` (use `NEXT_PUBLIC_ROOT_DOMAIN` env var via a passed prop)
  - Package: Badge
  - Status: green "Active" / red "Inactive" Badge
  - Created: formatted date
- Row click -> `/admin/tenants/{id}`
- Empty state when no tenants match filters

Filtering is client-side (filter the passed data array).

### 9.2 Create tenant creation wizard page

- [ ] Write file: `src/app/admin/tenants/new/page.tsx`

Server component that fetches packages (with module counts and module names) for step 2. Renders TenantWizard client component.

- [ ] Write file: `src/components/admin/tenant-wizard.tsx`

`'use client'` component with 3-step wizard.

State: `currentStep` (0, 1, 2), form data object holding all fields across steps.

**StepIndicator at top** with labels: "Basics", "Package", "Branding"

**Step 1: Basics**
- Clinic Name: text input, required
- Subdomain: text input with live preview below showing `{value}.{rootDomain}`
  - Validation: lowercase, alphanumeric + hyphens only, regex `/^[a-z0-9][a-z0-9-]*[a-z0-9]$/` (min 3 chars)
  - Debounced uniqueness check (300ms) calling `checkSubdomainAvailable` server action
  - Shows green checkmark "Available" or red X "Taken" inline
- Admin Email: text input, email validation
- Admin Password: text input type=password with show/hide toggle button (Eye/EyeOff icon)
  - Min 8 characters validation
- "Next" button (disabled until all fields valid + subdomain available)

**Step 2: Package**
- Radio card selection (grid of cards, 1 col mobile, 2-3 cols desktop)
- Each card shows:
  - Radio indicator (circle) on left
  - Package name (font-semibold)
  - Module count (text-sm muted)
  - List of included module names (small badges or comma-separated text)
- Selected card: indigo border, subtle indigo bg
- Pre-selects the package with most tenants (or first if tied)
- "Back" and "Next" buttons

**Step 3: Branding**
- LogoUpload component
- Primary Color: ColorPicker with default #6366f1
- Secondary Color: ColorPicker with default #10b981
- Default Mode: toggle/radio between Light and Dark (use Radio Group or two buttons)
- Live preview card: small card showing "Your Clinic" heading in primary color, a button in secondary color, logo if uploaded, with light/dark bg based on selected mode
- "Back" and "Create Tenant" buttons

**On Submit:**
- Show loading state on "Create Tenant" button
- Call `provisionTenant` server action with FormData (including logo file)
- On success: show success state within the page:
  - Checkmark animation or icon
  - "Clinic created!"
  - Login URL: `{subdomain}.{rootDomain}`
  - Admin email shown
  - "Go to Tenants" button
- On error: toast with error message, stay on step 3, form data preserved

### 9.3 Create subdomain check action

- [ ] Write file: `src/app/admin/tenants/actions.ts` (will be extended in 9.4)

**`checkSubdomainAvailable(subdomain: string)`**
1. Validate format
2. Query tenants table for existing subdomain
3. Also check reserved words: `app`, `www`, `api`, `admin`, `mail`, `ftp`
4. Return `{ available: boolean }`

### 9.4 Create tenant provisioning server action

- [ ] Add to: `src/app/admin/tenants/actions.ts`

**`provisionTenant(formData: FormData)`**

This is the most complex action. Steps:

1. Parse FormData: name, subdomain, adminEmail, adminPassword, packageId, primaryColor, secondaryColor, defaultMode, logo (File)
2. Validate all inputs with Zod
3. Check subdomain availability (again, server-side)
4. Start a try/catch block for rollback

5. Create tenant record in `public.tenants`:
```ts
const tenant = await prisma.tenant.create({
  data: {
    name, subdomain, packageId,
    primaryColor, secondaryColor, defaultMode,
    logoUrl: logo ? `/tenants/${subdomain}/logo.png` : null,
  }
})
```

6. Create PostgreSQL schema:
```sql
CREATE SCHEMA IF NOT EXISTS "tenant_{tenant.id}"
```

7. Execute tenant DDL template:
   - Get DDL from `getTenantDDL(`tenant_${tenant.id}`)`
   - Split using `sqlSplitter` (handles $$ blocks)
   - Execute each statement sequentially via `prisma.$executeRawUnsafe`

8. Create clinic admin user in tenant schema:
   - Hash password with bcryptjs
   - Insert into `tenant_{id}.users` table via raw SQL:
   ```sql
   INSERT INTO "tenant_{id}".users (id, email, password_hash, name, role, active, created_at)
   VALUES (gen_random_uuid(), $1, $2, $3, ARRAY['clinic_admin'], true, NOW())
   ```

9. Save logo file (if provided):
   - Create directory `/public/tenants/{subdomain}/` using `fs.mkdir` with `recursive: true`
   - Read file bytes from the File object
   - Write to `/public/tenants/{subdomain}/logo.png` using `fs.writeFile`

10. On success: `revalidatePath('/admin/tenants')`, return `{ success: true, tenantId: tenant.id }`

11. On error (catch block):
    - Drop schema if created: `DROP SCHEMA IF EXISTS "tenant_{id}" CASCADE`
    - Delete tenant record if created: `prisma.tenant.delete({ where: { id: tenant.id } })`
    - Remove logo directory if created
    - Return `{ error: 'specific error message' }`

### 9.5 Verify build

- [ ] Run `npm run build`
- [ ] Test full flow: create a tenant through all 3 wizard steps, verify schema created, admin user inserted, logo saved
- [ ] Verify the new tenant appears in the tenants list
- [ ] Test error cases: duplicate subdomain, invalid inputs
- [ ] Commit: `feat: tenant list with search/filter and 3-step creation wizard with provisioning`

---

## Task 10: Tenant Detail & Edit

### 10.1 Create tenant detail page

- [ ] Write file: `src/app/admin/tenants/[id]/page.tsx`

Server component that:
1. Fetches tenant by ID with package relation (include package with its modules)
2. If not found, return `notFound()`
3. Fetches quick stats from tenant schema via raw SQL:
   - `SELECT COUNT(*) FROM "tenant_{id}".users`
   - `SELECT COUNT(*) FROM "tenant_{id}".patients`
   - `SELECT COUNT(*) FROM "tenant_{id}".appointments`
   (Wrap in try/catch -- schema might not exist yet or tables might be empty)
4. Fetches all packages (for the settings tab dropdown)
5. Renders TenantDetail client component

### 10.2 Create TenantDetail component

- [ ] Write file: `src/components/admin/tenant-detail.tsx`

`'use client'` component.

Props: `tenant: TenantWithPackage`, `stats: { users, patients, appointments }`, `packages: Package[]`

Uses shadcn Tabs with 3 tabs:

**Tab 1: Overview**
- Tenant info card (white, shadow-sm):
  - Name (text-xl font-semibold)
  - Subdomain as clickable link: `{subdomain}.{rootDomain}` (opens in new tab)
  - Package: Badge
  - Status: Badge (Active green / Inactive red)
  - Created: formatted date
- Stats row (3 StatCards): Users, Patients, Appointments
- Branding preview card:
  - Shows logo (if exists), primary color swatch, secondary color swatch, mode label
  - Mini preview: small card with primary bg header, secondary accent button, logo in corner

**Tab 2: Settings**
- TenantSettingsForm component (see 10.3)

**Tab 3: Danger Zone**
- Red-bordered card with warning styling
- Activate/Deactivate section:
  - Current status display
  - If active: "Deactivate" red button -> ConfirmDialog: "Deactivating will prevent all staff and patients from accessing this clinic. Continue?"
  - If inactive: "Activate" green button -> immediate action, no confirmation
- Delete section:
  - "Delete Tenant" red button
  - ConfirmDialog with `requireConfirmation={tenant.name}`: "This will permanently delete all data for {name}. Type the clinic name to confirm."
  - On confirm: calls `deleteTenant` server action, redirects to `/admin/tenants`

### 10.3 Create TenantSettingsForm component

- [ ] Write file: `src/components/admin/tenant-settings-form.tsx`

`'use client'` component.

Props: `tenant: TenantWithPackage`, `packages: Package[]`

Editable form fields (all in a white card):
- Clinic Name: text input
- Subdomain: text input, **readonly/disabled** with lock icon and help text "Cannot be changed after creation"
- Package: Select dropdown populated from packages prop
- Primary Color: ColorPicker
- Secondary Color: ColorPicker
- Default Mode: Radio Group (Light / Dark)
- Multi-Doctor: Switch toggle
- Booking Flow: Radio Group (Doctor First / Single Page)
- Reminder Hours Before: number input (min 1, max 168)
- Logo: LogoUpload with `currentUrl={tenant.logoUrl}`

"Save Changes" button with loading state. On submit calls `updateTenant` server action. Toast: "Settings updated".

### 10.4 Create tenant server actions

- [ ] Add to: `src/app/admin/tenants/actions.ts`

**`updateTenant(id: string, formData: FormData)`**
1. Parse and validate with Zod
2. Handle logo file:
   - If new logo file provided, save to `/public/tenants/{subdomain}/logo.png`
   - Update `logoUrl` in DB
3. Update tenant record with all fields
4. `revalidatePath('/admin/tenants')`
5. `revalidatePath(`/admin/tenants/${id}`)`
6. Return `{ success: true }` or `{ error: string }`

**`toggleTenantStatus(id: string, active: boolean)`**
1. Update tenant `active` field
2. `revalidatePath('/admin/tenants')`
3. `revalidatePath(`/admin/tenants/${id}`)`
4. Return `{ success: true }`

**`deleteTenant(id: string)`**
1. Fetch tenant to get subdomain and verify existence
2. Drop PostgreSQL schema: `DROP SCHEMA IF EXISTS "tenant_{id}" CASCADE`
3. Delete tenant record (cascading)
4. Remove logo directory: `fs.rm(`/public/tenants/${subdomain}`, { recursive: true, force: true })`
5. `revalidatePath('/admin/tenants')`
6. Return `{ success: true }` or `{ error: string }`

### 10.5 Verify build

- [ ] Run `npm run build`
- [ ] Test: view tenant detail (all 3 tabs), edit settings, change package, upload new logo
- [ ] Test: deactivate tenant (confirm dialog), reactivate
- [ ] Test: delete tenant (type name to confirm), verify schema dropped and record deleted
- [ ] Commit: `feat: tenant detail with overview, settings, and danger zone`

---

## Task 11: Full Integration Test & Verification

### 11.1 End-to-end flow test

- [ ] Start the dev server: `npm run dev`
- [ ] Set up local DNS: access via `app.lvh.me:3000`

**First-run flow:**
1. Navigate to `app.lvh.me:3000` -- should redirect to `/admin/setup`
2. Create super admin account (fill all fields, submit)
3. Should auto-login and redirect to `/admin/dashboard`
4. Navigate to `app.lvh.me:3000/admin/setup` again -- should redirect to dashboard (setup only works once)

**Dashboard verification:**
1. Dashboard shows 0 tenants, 0 active, N packages (seeded)
2. Stats display correctly with context lines

**Module management:**
1. View modules -- 13 seeded modules visible
2. Add a new module (e.g., key: "sms_notifications", name: "SMS Notifications", category: "core")
3. Edit an existing module (change description)
4. Verify key field is disabled when editing

**Package management:**
1. View packages -- 3 seeded packages visible with correct module counts
2. Create a new package, toggle specific modules on/off, save
3. Edit a package, change modules, save
4. Try to delete a package with no tenants -- should succeed
5. Try to delete a package with tenants -- button should be disabled

**Tenant creation:**
1. Click "New Tenant" on dashboard or tenants page
2. Step 1: Fill clinic name, subdomain (test live validation + uniqueness check), admin email, password
3. Step 2: Select a package (verify module list shown on each card)
4. Step 3: Upload logo, pick colors, select mode, see live preview
5. Submit -- should show success state with login URL
6. Verify tenant appears in list and dashboard stats updated

**Tenant detail:**
1. Click on the created tenant in the list
2. Overview tab: verify info, stats (may be 0), branding preview
3. Settings tab: edit name, change package, change colors, save -- verify toast
4. Danger zone: deactivate, verify status badge changes, reactivate

**Tenant deletion:**
1. Create a throwaway tenant
2. Go to danger zone, click delete, type name to confirm
3. Verify tenant removed from list, schema dropped

**Auth:**
1. Sign out from sidebar
2. Try to access `/admin/dashboard` -- should redirect to login
3. Login with created credentials
4. Verify session persists across pages

**Mobile responsive:**
1. Resize browser to < 768px width
2. Verify sidebar hidden, hamburger visible
3. Open hamburger, verify Sheet overlay with nav items
4. Navigate via mobile nav, verify Sheet closes

### 11.2 Fix any issues found

- [ ] Address any bugs, styling issues, or missing functionality discovered during testing
- [ ] Ensure all loading states work (skeleton tables, spinner buttons)
- [ ] Ensure all empty states display correctly
- [ ] Ensure all error states handled (toast on server action failure)

### 11.3 Production build verification

- [ ] Run `npm run build` -- must complete with zero errors
- [ ] Run `npm start` and verify the production build works identically to dev

### 11.4 Final commit

- [ ] Commit all remaining fixes: `fix: integration test fixes and polish`

---

## Summary of Files Created

```
prisma.config.ts
prisma/schema.prisma
prisma/seed.ts

src/generated/prisma/                    (auto-generated, gitignored)

src/lib/db.ts                           (Prisma singleton)
src/lib/utils.ts                        (cn utility)
src/lib/auth.ts                         (NextAuth config)
src/lib/auth-types.ts                   (session type augmentation)
src/lib/first-run.ts                    (first-run check)
src/lib/tenant-ddl.ts                   (19-table DDL template)
src/lib/sql-splitter.ts                 (SQL statement splitter)
src/lib/tenant-headers.ts              (read tenant from headers)

src/middleware.ts                        (subdomain resolution + auth)

src/app/globals.css                     (Tailwind v4 @theme)
src/app/api/auth/[...nextauth]/route.ts (NextAuth API route)

src/app/admin/layout.tsx                (auth guard + layout switch)
src/app/admin/setup/page.tsx            (first-run setup)
src/app/admin/setup/setup-form.tsx      (setup form client component)
src/app/admin/setup/actions.ts          (createSuperAdmin action)
src/app/admin/login/page.tsx            (login page)
src/app/admin/login/login-form.tsx      (login form client component)
src/app/admin/dashboard/page.tsx        (dashboard)
src/app/admin/modules/page.tsx          (modules list)
src/app/admin/modules/modules-client.tsx (modules client component)
src/app/admin/modules/actions.ts        (module CRUD actions)
src/app/admin/packages/page.tsx         (packages list)
src/app/admin/packages/packages-client.tsx (packages client component)
src/app/admin/packages/new/page.tsx     (create package)
src/app/admin/packages/[id]/edit/page.tsx (edit package)
src/app/admin/packages/actions.ts       (package CRUD actions)
src/app/admin/tenants/page.tsx          (tenants list)
src/app/admin/tenants/tenants-client.tsx (tenants client component)
src/app/admin/tenants/new/page.tsx      (tenant creation wizard)
src/app/admin/tenants/[id]/page.tsx     (tenant detail)
src/app/admin/tenants/actions.ts        (tenant CRUD + provisioning actions)
src/app/admin/settings/page.tsx         (settings placeholder)

src/components/ui/                      (shadcn components, auto-generated)
src/components/page-header.tsx
src/components/stat-card.tsx
src/components/data-table.tsx
src/components/empty-state.tsx
src/components/confirm-dialog.tsx
src/components/step-indicator.tsx
src/components/color-picker.tsx
src/components/logo-upload.tsx
src/components/admin/admin-shell.tsx
src/components/admin/recent-tenants-table.tsx
src/components/admin/quick-actions.tsx
src/components/admin/module-dialog.tsx
src/components/admin/package-form.tsx
src/components/admin/tenant-wizard.tsx
src/components/admin/tenant-detail.tsx
src/components/admin/tenant-settings-form.tsx
```
