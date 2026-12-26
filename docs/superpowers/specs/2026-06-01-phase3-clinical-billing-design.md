# DentoD Phase 3 — Clinical Tools & Billing: Design Spec

**Date:** 2026-06-01
**Status:** Draft
**Scope:** Dental charting, treatment plans, prescriptions, x-ray uploads, post-op instructions, billing/invoicing, insurance split, financial reports
**Depends on:** Phase 1 (Admin) + Phase 2 (Tenant Staff Experience) complete

---

## 1. Goal

Complete the clinical and financial workflows. Doctors get dental charting with FDI numbering and 5-surface detail, treatment plan tracking, prescriptions, x-ray management, and post-op instructions. Billing staff get invoice generation, payment recording, insurance split calculations, and financial reports with CSV/PDF export. All images stored locally under `/public/tenants/{subdomain}/`.

---

## 2. What Exists (Phase 2)

- Tenant shell with collapsible sidebar, module-gated navigation
- Dashboard with stats, today's schedule
- Services CRUD, working hours, appointment calendar
- Patient management with tabbed detail view (Overview, Appointments, Clinical Notes, Billing placeholder)
- Public booking portal
- Clinical notes (SOAP format)
- All tenant data via raw SQL against `tenant_schema` tables
- Tables already exist in DDL: `dental_charts`, `tooth_conditions`, `treatment_plans`, `treatment_sessions`, `prescriptions`, `xrays`, `post_op_templates`, `post_op_instructions`, `invoices`, `invoice_items`, `payments`

---

## 3. Dental Charting

### FDI Tooth Chart (`/patients/[id]` → Dental Chart tab)

Module gated: `dental_charting`

**Visual tooth map:**
- 32 adult teeth in FDI numbering (11-18, 21-28, 31-38, 41-48)
- Upper jaw (quadrants 1-2) and lower jaw (quadrants 3-4)
- Each tooth is a clickable box showing tooth number
- Color-coded by overall condition:
  - Green: Healthy (no conditions or all healthy)
  - Yellow: Needs attention (caries, fracture)
  - Indigo: Active treatment (filling, crown, root canal in progress)
  - Red: Extracted/Missing
  - Gray: Not assessed yet

**Auto-create chart:** When a patient's Dental Chart tab is opened for the first time, auto-create a `dental_charts` record if none exists.

### 5-Surface Detail Panel

Clicking a tooth opens a detail panel (slide-out or inline expansion):
- Tooth number + name (e.g., "11 - Upper Right Central Incisor")
- 5 surfaces displayed as a cross/plus diagram:
  ```
       [B]
  [M] [O] [D]
       [L]
  ```
  B=Buccal, L=Lingual, M=Mesial, D=Distal, O=Occlusal/Incisal
- Each surface is a clickable area
- Clicking a surface opens a condition dropdown:
  - Healthy, Caries, Filling, Crown, Root Canal, Fracture, Implant, Veneer, Missing
- Each surface condition saved to `tooth_conditions` table
- Notes textarea per tooth
- Save button persists all changes

### Tooth Condition Colors (per surface)
- Healthy: green
- Caries: amber/yellow
- Filling: blue
- Crown: purple
- Root Canal: indigo
- Fracture: orange
- Implant: cyan
- Veneer: teal
- Missing: red (entire tooth)

---

## 4. Treatment Plans

Module gated: `treatment_plans`

### Treatment Plan List (`/patients/[id]` → Treatments tab)

- List of treatment plans for this patient
- Each plan shows: title, status (active/completed/cancelled), teeth involved, session progress (e.g., "2 of 4 sessions complete")
- "New Treatment Plan" button

### Create/Edit Treatment Plan

Dialog or inline form:
- Title (e.g., "Root Canal - Tooth 12")
- Teeth selection (multi-select from FDI numbers, clickable from chart)
- Number of sessions (e.g., 3)
- Status: active / completed / cancelled
- Doctor (auto-filled from session)

### Treatment Sessions

Each plan has N sessions (stored in `treatment_sessions`):
- Sequence number (1, 2, 3...)
- Status: pending / completed
- Linked appointment (optional — select from patient's appointments)
- Notes
- Completed date

Visual progress bar showing completed / total sessions.

---

## 5. Prescriptions

Module gated: `prescriptions`

### Prescription List (`/patients/[id]` → Prescriptions tab — new tab)

- Chronological list of prescriptions
- Each shows: date, doctor name, items summary
- "New Prescription" button (doctor/clinic_admin only)

### Create Prescription

Dialog form:
- Linked appointment (select dropdown)
- Items (dynamic list, add/remove rows):
  - Drug name (text input)
  - Dosage (text, e.g., "500mg")
  - Frequency (text, e.g., "3x daily")
  - Duration (text, e.g., "7 days")
  - Notes (text)
- Items stored as JSONB in `prescriptions.items`

### Print Prescription

Button that opens a print-friendly view (`window.print()` with print-specific CSS):
- Clinic name + logo at top
- Patient name, date
- Prescription items in a table
- Doctor name + signature line at bottom

---

## 6. X-Ray Uploads

Module gated: `xray_uploads`

### X-Ray Gallery (`/patients/[id]` → X-Rays tab — new tab)

- Grid of uploaded x-ray images
- Each image shows: thumbnail, date, tooth reference (FDI number), notes
- Click to view full-size in a lightbox/dialog
- "Upload X-Ray" button

### Upload X-Ray

Dialog form:
- File upload (drag & drop, accepts image/*)
- Tooth reference (optional — select FDI number)
- Notes (textarea)
- Linked appointment (optional select)

### File Storage

Files saved to: `/public/tenants/{subdomain}/xrays/{patient_id}/{filename}`
- Directory created on upload via `fs.mkdir({ recursive: true })`
- URL stored in `xrays.url` as `/tenants/{subdomain}/xrays/{patient_id}/{filename}`
- Filename: `{timestamp}-{original_name}` to avoid collisions

---

## 7. Post-Op Instructions

Module gated: `post_op`

### Template Management (`/settings` → Post-Op Templates section or new tab)

Clinic admin manages templates:
- List of templates (name, preview)
- CRUD: add/edit/delete templates
- Each template: name + content (rich text or markdown textarea)
- Default templates seeded: Root Canal, Extraction, Filling, Whitening, General

### Issue Post-Op Instructions

From patient detail or appointment detail:
- Select a template (pre-fills content)
- Or write custom content
- Content is editable before saving
- Save → creates `post_op_instructions` record
- "Email to Patient" button (placeholder — shows toast "Email integration coming soon")
- "Print" button (window.print with formatted layout)

### Post-Op Tab (`/patients/[id]` → Post-Op tab — new tab)

List of issued instructions:
- Date, template name (or "Custom"), content preview
- Click to view full content
- Print button per instruction

---

## 8. Billing & Invoicing

Module gated: `billing`

### Invoice List (`/billing` page — replace placeholder)

Data table:
- Columns: Invoice #, Patient, Date, Amount, Status, Actions
- Status badges: Draft (gray), Sent (blue), Partially Paid (amber), Paid (green), Overdue (red)
- Search by patient name
- Filter by status
- "New Invoice" button

### Create Invoice (`/billing/new`)

Form:
- Patient (search/select)
- Linked appointment (optional)
- Doctor (auto-filled or select)
- Line items (dynamic rows):
  - Description (text or select from services)
  - Quantity (number, default 1)
  - Unit price (number)
  - Total (auto-calculated: qty * price)
- Subtotal (auto-calculated)
- Insurance:
  - Insurance percentage (0-100, default from patient record or 0)
  - Insurance amount (auto: subtotal * percentage)
  - Patient amount (auto: subtotal - insurance amount)
- Notes (textarea)
- Save as Draft / Send to Patient

### Invoice Detail (`/billing/[id]`)

View invoice with all details:
- Header: clinic name, logo, invoice number, date
- Patient info
- Line items table
- Insurance split display
- Payment history
- Status with action buttons:
  - Draft → "Mark as Sent"
  - Sent → "Record Payment" / "Mark as Paid"
  - Partially Paid → "Record Payment" / "Mark as Paid"
- "Print Invoice" button
- "Download PDF" button (server-rendered HTML-to-print, not @react-pdf for now)

### Record Payment

Dialog form:
- Amount (number, pre-filled with remaining balance)
- Method: Cash / Card / Bank Transfer / Insurance
- Date (date input, defaults to today)
- Notes
- Creates `payments` record
- Updates invoice status (if fully paid → "Paid", else → "Partially Paid")

### Invoice Status Logic
- `draft` — just created, not sent
- `sent` — sent to patient (or marked as sent)
- `partially_paid` — some payments recorded, total < subtotal
- `paid` — payments total >= patient_amount
- `overdue` — sent but unpaid after 30 days (calculated, not stored)

---

## 9. Insurance

Part of billing module (`insurance` module adds extra features on top of `billing`).

When `insurance` module is enabled:
- Patient records get an "Insurance" section: insurance provider, policy number, co-pay percentage
- Invoice creation shows insurance split calculator
- Invoice detail shows insurance vs patient amounts
- Financial reports include insurance claims tracking

When only `billing` is enabled (no `insurance`):
- No insurance fields on patients
- Invoices show simple total without split

---

## 10. Financial Reports

Module gated: `financial_reports`

### Reports Page (`/reports` — new nav item)

Three report types accessible via tabs:

**Tab 1: Monthly Revenue**
- Month/year selector
- Stats cards: total revenue, by-service breakdown, by-doctor breakdown
- Simple table with rows per service or doctor

**Tab 2: Outstanding Invoices (Aging Report)**
- Buckets: Current (0-30 days), 31-60 days, 61-90 days, 90+ days
- Table of unpaid invoices with patient name, amount, days outstanding
- Total per bucket

**Tab 3: Insurance Claims**
- Only shown if `insurance` module enabled
- List of invoices with insurance component
- Status: Submitted / Approved / Rejected (manual tracking)
- Totals

### Export
- "Export CSV" button on each report tab
- Generates CSV file for download (server action returns CSV string, client triggers download)

---

## 11. Patient Detail Tabs Update

The patient detail page gets additional tabs:

Current tabs: Overview, Appointments, Clinical Notes, Billing (placeholder)

New tabs:
- **Dental Chart** — tooth chart + 5-surface detail (gated: `dental_charting`)
- **Treatments** — treatment plans + sessions (gated: `treatment_plans`)
- **Prescriptions** — prescription list + create (gated: `prescriptions`)
- **X-Rays** — image gallery + upload (gated: `xray_uploads`)
- **Post-Op** — issued instructions (gated: `post_op`)
- **Billing** — invoices for this patient (replace placeholder, gated: `billing`)

Tab order: Overview, Dental Chart, Appointments, Treatments, Clinical Notes, Prescriptions, X-Rays, Post-Op, Billing

---

## 12. File Storage Structure

```
/public/tenants/{subdomain}/
  logo.png                           (from Phase 1)
  xrays/{patient_id}/
    {timestamp}-{filename}.jpg
    {timestamp}-{filename}.png
  documents/
    invoices/{invoice_id}.html        (printable invoice)
```

All file operations use `fs/promises` (mkdir, writeFile, readFile, rm). URLs stored in DB as relative paths starting with `/tenants/`.

---

## 13. Sidebar Navigation Update

Add new nav items (module-gated):

| Nav Item | Module | Roles | Path |
|---|---|---|---|
| Billing | `billing` | clinic_admin, billing_staff | `/billing` |
| Reports | `financial_reports` | clinic_admin, billing_staff | `/reports` |

"Billing" already exists in sidebar from Phase 2 (was placeholder). "Reports" is new.

---

## 14. Out of Scope (Phase 3)

- Email sending via Resend (placeholder buttons only)
- Patient portal (self-service login)
- Drag-and-drop appointment rescheduling
- Real PDF generation (@react-pdf) — use print-friendly HTML instead
- Advanced insurance claim workflow (just manual status tracking)
- Reminders/notifications (node-cron)
