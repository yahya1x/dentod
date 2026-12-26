# DentoD — Dental Clinic SaaS: Design Spec

**Date:** 2026-05-31
**Status:** Approved for implementation planning

---

## 1. Product Overview

DentoD is a multi-tenant SaaS platform for dental clinics. Each clinic (tenant) gets its own isolated environment with a branded subdomain. The system covers the full operational lifecycle of a dental clinic: patient booking, appointment management, clinical charting, treatment tracking, billing, and post-visit care.

Payments between clinics and the platform operator are handled outside the system (manual). The system does not process subscription payments.

---

## 2. Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) — full-stack monolith |
| Language | TypeScript |
| Database | PostgreSQL — schema-per-tenant isolation |
| ORM | Prisma — dynamic client factory per request |
| Auth | NextAuth.js v5 |
| Email | Resend — transactional + reminders |
| File Storage | Cloudinary — x-rays, logos, attachments |
| Styling | Tailwind CSS + shadcn/ui |
| Cron | node-cron — runs inside the Next.js process |
| Deployment | AWS EC2 + PM2 |
| Config | All secrets and DB URL in `.env` |

---

## 3. Multi-Tenancy Architecture

### Subdomain Routing

Every clinic is accessed via its own subdomain: `clinicname.dentod.com`. The Super Admin panel lives at `app.dentod.com`.

Next.js middleware runs on every request. It reads the subdomain from the `Host` header, looks up the tenant in the `public.tenants` table, and injects `tenantId` and `tenantSchema` into the request context (via headers or a request store).

If the subdomain is unknown or the tenant is inactive, middleware returns a 404 page.

### Database Schema Strategy

PostgreSQL uses a schema-per-tenant model:

- **`public` schema** — cross-tenant data only:
  - `tenants` (id, name, subdomain, logo_url, primary_color, secondary_color, default_mode, is_multi_doctor, booking_flow, active)
  - `super_admins`

- **`tenant_{id}` schema** — all clinic data, fully isolated:
  - `users`, `patients`, `appointments`, `dental_charts`, `tooth_conditions`, `treatment_plans`, `treatment_sessions`, `clinical_notes`, `prescriptions`, `xrays`, `invoices`, `invoice_items`, `payments`, `reminders`, `post_op_templates`, `services`, `working_hours`

### Prisma Client Factory

A `getTenantPrisma(tenantSchema: string)` factory function returns a Prisma client instance with `search_path` set to the tenant schema via a raw `SET search_path` query before each transaction. All API routes and Server Actions call this factory — never the default global Prisma client.

Migrations run against each tenant schema individually. A migration runner script iterates all active tenants and applies pending migrations.

---

## 4. Roles & Permissions

Six roles exist in the system. Role checks are enforced in middleware and in each Server Action/API route.

| Role | Scope | Key Permissions |
|---|---|---|
| **Super Admin** | Platform-wide (`app.dentod.com`) | Manage tenants, activate/deactivate clinics, view platform analytics |
| **Clinic Admin** | Own tenant | Manage staff, configure branding, services, working hours, booking flow, clinic mode. Full access to all data |
| **Doctor** | Own appointments & patients only | View own schedule, access patient charts for own patients, add clinical notes, dental charts, treatment plans, prescriptions, x-rays, generate invoices |
| **Receptionist** | Own tenant | Book/reschedule/cancel appointments, view all doctors' calendars, patient onboarding & check-in, process payments, send manual reminders. No access to clinical notes |
| **Billing Staff** | Own tenant | View/manage invoices, record payments, insurance claim tracking, financial reports. No access to clinical data or scheduling |
| **Patient** | Own data only | Book appointments, fill pre-visit intake forms, view appointment history, download invoices, view treatment summaries (read-only), receive email reminders |

A single user can hold multiple roles within a clinic (e.g., a solo doctor who is also the admin). Role assignment is managed by Clinic Admin.

---

## 5. Clinic Configuration

Clinic Admin controls the following settings that change system behavior globally for their clinic:

| Setting | Options | Effect |
|---|---|---|
| `is_multi_doctor` | true / false | Switches calendar from day-timeline (single) to multi-doctor week grid |
| `booking_flow` | `doctor_first` / `single_page` | Changes the public booking portal layout |
| `default_mode` | `light` / `dark` | Sets default theme for staff app and patient portal |
| `primary_color` | HEX string | Primary accent color applied via CSS variable |
| `secondary_color` | HEX string | Secondary accent color applied via CSS variable |
| `logo_url` | Cloudinary URL | Shown in sidebar, booking portal, and emails |
| `reminder_hours_before` | Number (default: 48) | How many hours before appointment to send first reminder |

---

## 6. Branding & Theming

Tenant branding is applied at the HTTP response level. The Next.js middleware reads `primary_color`, `secondary_color`, `default_mode`, and `logo_url` from the resolved tenant and sets them as custom response headers. The root layout reads these headers and injects them as CSS custom properties on the `<html>` element:

```css
--primary: #6366f1;
--secondary: #10b981;
```

Tailwind is configured to use these variables as color tokens throughout the entire UI. Dark mode is controlled via the `dark` class on `<html>`, toggled by the user's preference (which overrides the clinic default and is persisted in a cookie).

The booking portal, staff app, patient portal, and transactional emails all respect the tenant theme. Email templates use inline styles derived from the same color values stored in the tenant record.

---

## 7. Public Booking Portal

Accessible at `clinicname.dentod.com` without login. The layout is controlled by the `booking_flow` setting.

### Doctor-First Flow (default)
1. Patient sees a card grid of all active doctors with their specialty and next available slot
2. Patient selects a doctor (or "Any available")
3. Patient selects a service
4. Calendar appears showing available slots for that doctor
5. Patient selects a slot
6. Patient logs in or registers (creates patient account) to confirm
7. Confirmation email sent immediately

### Single-Page Flow
All selections (service, doctor, date, time) on one page. Dropdowns update the calendar inline. Same login/register step before confirmation.

Both flows show the clinic logo, apply tenant branding, and support dark/light mode.

---

## 8. Appointment Calendar

### Single-Doctor Mode (`is_multi_doctor: false`)
- Default view: Day timeline with hour-by-hour appointment blocks
- Week strip at the top for navigation
- Appointment blocks are color-coded by status (confirmed, pending, completed, cancelled)
- Views: Day / Week / Month
- Doctor sees only their own appointments
- Receptionist sees same view but can switch between doctors

### Multi-Doctor Mode (`is_multi_doctor: true`)
- Default view: Week grid with doctors as columns
- Doctor's own column is highlighted; other columns are visible but dimmed
- Receptionist and Clinic Admin see all columns equally
- Time slots show patient name and treatment type
- Empty slots are clickable to book a new appointment

Both modes support:
- Click appointment to see patient summary (name, treatment, form status)
- Drag-and-drop to reschedule (with confirmation prompt)
- "New Appointment" button from any view
- Color-coded appointment status

---

## 9. Patient Onboarding & Portal

### Onboarding Flow
1. Patient registers via booking portal (email + password)
2. After registration, patient fills a **pre-visit intake form** before their first appointment:
   - Personal details, emergency contact
   - Medical history (conditions, medications, allergies)
   - Dental history (last visit, previous treatments, concerns)
3. Form completion status is visible to staff ("Forms complete ✓" on appointment card)
4. Receptionist can also onboard a walk-in patient manually from the staff app

### Patient Portal (authenticated)
Accessible at `clinicname.dentod.com/portal`:
- Upcoming and past appointments
- Book a new appointment
- Pre-visit intake form (fill or update)
- Treatment summaries (read-only view of what doctors wrote)
- Download invoices and receipts
- Dark/light mode toggle (persisted per user)

---

## 10. Dental Chart & Clinical Tools

### Dental Chart
- FDI numbering system (11–18, 21–28, 31–38, 41–48)
- Full mouth diagram with upper and lower jaws
- Each tooth is color-coded: Healthy (green) / Needs Attention (yellow) / Active Treatment (purple) / Extracted/Missing (red)
- Clicking a tooth opens the **5-surface detail panel**:
  - Five surfaces rendered as a spatial diagram: Buccal (B), Lingual (L), Mesial (M), Distal (D), Occlusal/Incisal (O)
  - Each surface has its own condition: Healthy, Caries, Filling, Crown, Root Canal, Fracture, etc.
  - Conditions are selectable from a dropdown on each surface

### Patient Record Tabs
Each patient has a tabbed record visible to authorized staff:
1. **Dental Chart** — FDI chart + surface detail
2. **Appointments** — full history with status and notes
3. **Clinical Notes** — per-session notes by doctor, timestamped
4. **Treatments** — treatment plans with multi-session progress tracking
5. **X-Rays** — uploaded images with date and tooth reference, Cloudinary-hosted
6. **Post-Op** — issued instructions with delivery status
7. **Billing** — invoice history for this patient

### Treatment Plans
- Doctor creates a treatment plan linked to one or more teeth
- Plan has N sessions; each session is marked complete after the visit
- Progress tracker shows completed / current / upcoming sessions

### Prescriptions
- Doctor writes a prescription linked to an appointment
- Fields: drug name, dosage, frequency, duration, notes
- Prescription is saved to patient record and can be printed

### Post-Op Instructions
- Doctor selects a template (Root Canal, Extraction, Filling, Whitening, Custom) or writes custom instructions
- Clinic Admin manages the template library in Settings
- Doctor can email instructions directly to the patient from the patient record
- Instructions are saved with the appointment record
- Print option available for paper handout

---

## 11. Billing & Invoicing

### Invoice Generation
- Invoices are auto-generated from a completed appointment or manually by doctor/receptionist
- Invoice items are pulled from the treatment plan (services + quantities)
- Insurance split: set co-pay percentage per patient; invoice shows patient share and insurance share separately

### Invoice Statuses
`Draft` → `Sent` → `Partially Paid` → `Paid` | `Overdue`

### Payment Recording
- Payment methods: Cash, Card, Bank Transfer, Insurance
- Multiple partial payments supported per invoice
- Each payment is logged with method, amount, date, and recorded-by user

### Invoice Actions
- Email invoice to patient (PDF attached via Resend)
- Print invoice
- Mark as paid
- Record partial payment

### Financial Reports
- Monthly revenue — breakdowns by doctor and by service type
- Insurance claims — submitted, approved, rejected
- Outstanding invoices — aging report (30/60/90 days)
- Export to CSV or PDF

---

## 12. Reminder & Notification System

All notifications are email-only via Resend. `node-cron` runs inside the Next.js process on EC2 and checks for due reminders every 15 minutes.

### Automated Emails

| Trigger | Recipient | Content |
|---|---|---|
| Appointment booked | Patient | Confirmation with date, time, doctor, clinic address |
| Appointment booked | Doctor | New booking notification with patient name and treatment |
| `reminder_hours_before` (default 48h) before appointment | Patient | Reminder with appointment details and cancel/reschedule link |
| 2 hours before appointment | Patient | Final reminder |
| Every day at 7:00 AM | Doctor | Daily schedule digest — full list of patients, times, treatments, form completion status |
| 24 hours after appointment | Patient | Post-op instructions (if issued) + invoice link |
| Appointment cancelled | Patient + Doctor | Cancellation confirmation |
| Appointment rescheduled | Patient + Doctor | Updated appointment details |

### Reminder Architecture
When an appointment is created, a `reminders` record is inserted for each scheduled email (one per trigger type) with a `send_at` timestamp. The cron job queries `WHERE send_at <= NOW() AND sent = false`, sends via Resend, and marks `sent = true`. This approach is idempotent and survives EC2 restarts.

---

## 13. Package & Feature Gating

The platform owner defines packages. Each package is a named set of enabled modules. A tenant is assigned exactly one package. The system enforces module access at three levels: middleware (route guards), Server Actions (API-level checks), and UI (conditional rendering via a hook).

### Defined Modules

| Module Key | Description |
|---|---|
| `booking_portal` | Public online booking (all packages) |
| `reminders` | Automated email reminders |
| `patient_portal` | Patient account, intake forms, portal |
| `multi_doctor` | Multi-doctor mode & week grid calendar |
| `dental_charting` | Full FDI dental chart + 5-surface detail |
| `clinical_notes` | Per-session clinical notes |
| `treatment_plans` | Multi-session treatment plan tracking |
| `prescriptions` | Prescription writing & records |
| `xray_uploads` | X-ray upload and storage |
| `post_op` | Post-op instruction templates & email |
| `billing` | Invoices, payments, payment recording |
| `insurance` | Insurance split, claim tracking |
| `financial_reports` | Revenue reports, aging report, CSV/PDF export |

### Default Packages

| Package | Included Modules |
|---|---|
| **Starter** | `booking_portal`, `reminders` |
| **Professional** | All Starter + `patient_portal`, `multi_doctor`, `dental_charting`, `clinical_notes`, `treatment_plans`, `prescriptions`, `xray_uploads`, `post_op`, `billing` |
| **Premium** | All Professional + `insurance`, `financial_reports` |

Super Admin can create new packages, rename existing ones, and change which modules each package includes. Changes take effect immediately for all tenants on that package.

### Enforcement Architecture

- `public.packages` stores package definitions with a `features: text[]` column
- `public.tenants` has a `package_id` foreign key
- Middleware resolves the tenant, loads their package features, and injects them as a request header (`x-tenant-features: billing,dental_charting,...`)
- Server-side: `requireFeature(feature, tenantFeatures)` throws a 403 if the module is not in the tenant's feature list. Called at the top of every gated Server Action and API route
- Client-side: `useFeature(feature)` hook reads from a React context populated at layout level. Returns `false` for missing modules — sidebar items, tabs, and buttons are hidden rather than showing an error
- When a Clinic Admin tries to access a gated setting (e.g., `is_multi_doctor` toggle on a Starter plan), the UI shows an upgrade prompt instead of the control

### Settings Constraints by Package

Some Clinic Settings are only available when the corresponding module is active:
- `is_multi_doctor` toggle → requires `multi_doctor`
- `booking_flow` toggle → requires `booking_portal`
- `reminder_hours_before` → requires `reminders`
- Post-op template management → requires `post_op`

---

## 14. Super Admin Panel

Accessible at `app.dentod.com`. Separate auth from tenant staff.

Features:
- List all tenants with status (active / inactive / trial) and current package
- Create new tenant (name, subdomain, initial admin email, assign package)
- Activate / deactivate a tenant
- Change a tenant's package (takes effect immediately)
- View per-tenant stats: total patients, total appointments, last active date
- Impersonate a tenant (for support purposes) — logs into their subdomain as Clinic Admin
- Manage packages: create, rename, edit module list for any package

---

## 15. Data Model Summary

### `public` schema

```
packages
  id, name, features (text[]), created_at

tenants
  id, name, subdomain, logo_url, primary_color, secondary_color,
  default_mode, is_multi_doctor, booking_flow, reminder_hours_before,
  package_id (fk -> packages), active, created_at

super_admins
  id, email, password_hash, created_at
```

### `tenant_{id}` schema (unchanged — feature gating lives in `public` schema only)

```
users
  id, email, password_hash, name, role[], avatar_url, active, created_at

patients
  id, email, name, dob, gender, blood_type, phone,
  emergency_contact, medical_history (json), created_at

intake_forms
  id, patient_id, completed_at, form_data (json)

appointments
  id, patient_id, doctor_id, service_id, start_at, end_at,
  status, notes, created_by, created_at

services
  id, name, duration_minutes, price, active

working_hours
  id, doctor_id (nullable = clinic default), day_of_week, start_time, end_time, is_off

dental_charts
  id, patient_id, created_at

tooth_conditions
  id, chart_id, fdi_number, surface (enum: B/L/M/D/O), condition, notes, updated_at

treatment_plans
  id, patient_id, doctor_id, title, teeth (int[]), status, created_at

treatment_sessions
  id, plan_id, appointment_id, sequence, status, notes, completed_at

clinical_notes
  id, appointment_id, doctor_id, content, created_at

prescriptions
  id, appointment_id, patient_id, doctor_id, items (json), created_at

xrays
  id, patient_id, appointment_id, fdi_number, url, notes, created_at

post_op_instructions
  id, appointment_id, patient_id, template_id, content, emailed_at, created_at

post_op_templates
  id, name, content, created_by, created_at

invoices
  id, patient_id, appointment_id, doctor_id, status,
  insurance_percent, subtotal, patient_amount, insurance_amount, created_at

invoice_items
  id, invoice_id, description, quantity, unit_price, total

payments
  id, invoice_id, amount, method, recorded_by, paid_at

reminders
  id, appointment_id, type, recipient_email, send_at, sent, sent_at
```

---

## 16. Key Constraints & Decisions

- **No in-app payments**: DentoD does not process clinic subscription payments. Zo handles this manually.
- **Email only**: No SMS or WhatsApp. Resend handles all transactional emails.
- **Responsive web only**: No native mobile app. The web app is fully responsive for mobile browsers.
- **EC2 deployment**: PM2 manages the Next.js process. PostgreSQL URL is in `.env`. No Vercel or serverless functions.
- **node-cron**: Runs inside the app process. Cron job fires every 15 minutes to process due reminders.
- **Cloudinary**: All file uploads (x-rays, logos, attachments) go to Cloudinary. URLs stored in DB.
- **FDI numbering**: Tooth chart uses FDI World Dental Federation numbering (11–48), not Universal numbering.
- **Schema migrations**: A migration CLI script iterates all tenant schemas and applies Prisma migrations. Run manually on deploy.
- **Patient dark mode**: Patients can always override the clinic's default dark/light mode setting. Preference stored in a cookie.
- **Invoice PDF generation**: Invoice PDFs are generated server-side using `@react-pdf/renderer`. The PDF is rendered in a Next.js API route, attached to the Resend email as a buffer, and also available as a direct download link from the patient portal and billing screen.
