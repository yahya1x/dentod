# Contact Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a contact form to the marketing site, store submissions in PostgreSQL, show them in the admin dashboard, and send Slack notifications on new submissions.

**Architecture:** Public contact form submits via server action -> validates with Zod -> stores in `contact_submissions` table -> fires Slack webhook. Admin panel gets a new "Contact" sidebar item linking to a submissions list page with read/unread tracking.

**Tech Stack:** Next.js server actions, Prisma (PostgreSQL), Zod validation, Slack Incoming Webhook, Tailwind CSS

---

### Task 1: Add ContactSubmission model to Prisma schema

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: Add the model to schema**

Add at the end of `prisma/schema.prisma`:

```prisma
model ContactSubmission {
  id        String   @id @default(cuid())
  name      String
  email     String
  phone     String
  message   String
  clinicName String? @map("clinic_name")
  read      Boolean  @default(false)
  createdAt DateTime @default(now()) @map("created_at")

  @@map("contact_submissions")
}
```

- [ ] **Step 2: Push schema to database**

Run: `npx prisma db push`
Expected: Model synced, no errors.

- [ ] **Step 3: Regenerate Prisma client**

Run: `npx prisma generate`
Expected: Client generated at `src/generated/prisma`

- [ ] **Step 4: Commit**

```bash
git add prisma/schema.prisma src/generated/prisma
git commit -m "feat: add ContactSubmission model to schema"
```

---

### Task 2: Add "Contact" link to marketing nav

**Files:**
- Modify: `src/app/(marketing)/components/marketing-nav.tsx`

- [ ] **Step 1: Add Contact to navLinks array**

Change:
```ts
const navLinks = [
  { label: 'Features', href: '/features' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
]
```

To:
```ts
const navLinks = [
  { label: 'Features', href: '/features' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact' },
]
```

- [ ] **Step 2: Add Contact link to desktop nav** (after the Blog link, before the closing `</nav>`)

```tsx
<Link
  href="/contact"
  className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
>
  Contact
</Link>
```

- [ ] **Step 3: Commit**

```bash
git add src/app/(marketing)/components/marketing-nav.tsx
git commit -m "feat: add Contact link to marketing nav"
```

---

### Task 3: Create contact form server action

**Files:**
- Create: `src/app/(marketing)/contact/actions.ts`

- [ ] **Step 1: Write the server action**

```ts
'use server'

import { z } from 'zod'
import { prisma } from '@/lib/db'

const contactSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(1, 'Phone number is required'),
  message: z.string().min(1, 'Message is required'),
  clinicName: z.string().optional(),
})

export async function submitContact(
  formData: FormData
): Promise<{ success: true } | { error: string }> {
  const raw = {
    name: formData.get('name'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    message: formData.get('message'),
    clinicName: formData.get('clinicName') || undefined,
  }

  const parsed = contactSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const submission = await prisma.contactSubmission.create({
    data: parsed.data,
  })

  // Send Slack notification (fire-and-forget)
  try {
    await fetch(
      '',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `New Contact Submission\nName: ${parsed.data.name}\nEmail: ${parsed.data.email}\nPhone: ${parsed.data.phone}${parsed.data.clinicName ? `\nClinic: ${parsed.data.clinicName}` : ''}\nMessage: ${parsed.data.message}`,
        }),
      }
    )
  } catch {
    // Slack failure should not block the submission
  }

  return { success: true }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/(marketing)/contact/actions.ts
git commit -m "feat: contact form server action with Slack webhook"
```

---

### Task 4: Rewrite contact page with form

**Files:**
- Modify: `src/app/(marketing)/contact/page.tsx`
- Create: `src/app/(marketing)/contact/contact-form.tsx`

- [ ] **Step 1: Create client-side contact form component**

Create `src/app/(marketing)/contact/contact-form.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { submitContact } from './actions'

export function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    const formData = new FormData(e.currentTarget)
    const result = await submitContact(formData)

    if ('error' in result) {
      setErrorMsg(result.error)
      setStatus('error')
    } else {
      setStatus('success')
      e.currentTarget.reset()
    }
  }

  if (status === 'success') {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-8 text-center" style={{ boxShadow: '0 1px 3px 0 rgba(20,184,166,0.08)' }}>
        <h3 className="text-lg font-semibold text-slate-900">Thank you!</h3>
        <p className="mt-2 text-[14px] text-slate-500">We received your message and will get back to you within 24 hours.</p>
        <button
          onClick={() => setStatus('idle')}
          className="mt-4 text-[14px] font-semibold text-teal-600 hover:text-teal-700 transition-colors"
        >
          Send another message
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {errorMsg}
        </div>
      )}

      <div>
        <label htmlFor="name" className="block text-[13px] font-medium text-slate-700 mb-1.5">Name</label>
        <input
          id="name"
          name="name"
          type="text"
          required
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
          placeholder="Your full name"
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-[13px] font-medium text-slate-700 mb-1.5">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label htmlFor="phone" className="block text-[13px] font-medium text-slate-700 mb-1.5">Phone Number</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          required
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
          placeholder="+1 (555) 000-0000"
        />
      </div>

      <div>
        <label htmlFor="clinicName" className="block text-[13px] font-medium text-slate-700 mb-1.5">
          Clinic Name <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <input
          id="clinicName"
          name="clinicName"
          type="text"
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
          placeholder="Your clinic name"
        />
      </div>

      <div>
        <label htmlFor="message" className="block text-[13px] font-medium text-slate-700 mb-1.5">Message</label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-teal-400 focus:ring-2 focus:ring-teal-100 resize-none"
          placeholder="How can we help?"
        />
      </div>

      <button
        type="submit"
        disabled={status === 'loading'}
        className="w-full rounded-xl bg-teal-600 px-6 py-3 text-[14px] font-semibold text-white transition-all hover:bg-teal-700 hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
        style={{ boxShadow: '0 1px 3px 0 rgba(20,184,166,0.3)' }}
      >
        {status === 'loading' ? 'Sending...' : 'Send Message'}
      </button>
    </form>
  )
}
```

- [ ] **Step 2: Rewrite the contact page**

Replace `src/app/(marketing)/contact/page.tsx` entirely:

```tsx
import type { Metadata } from 'next'
import { ContactForm } from './contact-form'

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Get in touch with the DentoD team. We are here to help you modernize your dental practice.',
}

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-[#f8f9fc]">
      <section className="pt-20 pb-16">
        <div className="mx-auto max-w-[700px] px-5 md:px-8">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 text-center">
            Get in Touch
          </h1>
          <p className="mt-4 text-center text-[16px] text-slate-500 leading-relaxed">
            Have questions about DentoD? Want to see how it works for your clinic? Reach out and
            we will get back to you within 24 hours.
          </p>

          <div className="mt-12 space-y-8">
            {/* Contact Form */}
            <div className="rounded-2xl border border-slate-200/60 bg-white p-6 md:p-8" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
              <ContactForm />
            </div>

            {/* Email */}
            <div className="rounded-2xl border border-slate-200/60 bg-white p-6 text-center" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
              <h2 className="text-lg font-semibold text-slate-900">Email Us</h2>
              <p className="mt-2 text-[14px] text-slate-500">For general inquiries, support, or partnership opportunities.</p>
              <a
                href="mailto:apricopt@gmail.com"
                className="mt-4 inline-block text-[15px] font-semibold text-teal-600 hover:text-teal-700 transition-colors"
              >
                apricopt@gmail.com
              </a>
            </div>

            {/* Book a Demo */}
            <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-6 text-center" style={{ boxShadow: '0 1px 3px 0 rgba(20,184,166,0.08)' }}>
              <h2 className="text-lg font-semibold text-slate-900">Book a Demo</h2>
              <p className="mt-2 text-[14px] text-slate-500">See DentoD in action with a personalized walkthrough for your clinic.</p>
              <a
                href="https://calendar.app.google/QEHxdXGx6biwX8gz9"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block rounded-xl bg-teal-600 px-6 py-2.5 text-[14px] font-semibold text-white transition-all hover:bg-teal-700 hover:shadow-md"
              >
                Schedule a Call
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/(marketing)/contact/
git commit -m "feat: contact page with form, email update, remove Based In"
```

---

### Task 5: Add Contact to admin sidebar

**Files:**
- Modify: `src/components/admin/admin-shell.tsx`

- [ ] **Step 1: Add MessageSquare import and Contact nav item**

Add `MessageSquare` to the lucide-react import. Add Contact item to NAV_ITEMS between Modules and Settings:

```ts
const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Tenants', href: '/admin/tenants', icon: Building2 },
  { label: 'Packages', href: '/admin/packages', icon: Package },
  { label: 'Modules', href: '/admin/modules', icon: Puzzle },
  { label: 'Contact', href: '/admin/contact', icon: MessageSquare },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
]
```

- [ ] **Step 2: Commit**

```bash
git add src/components/admin/admin-shell.tsx
git commit -m "feat: add Contact to admin sidebar nav"
```

---

### Task 6: Create admin contact page

**Files:**
- Create: `src/app/admin/contact/page.tsx`
- Create: `src/app/admin/contact/actions.ts`
- Create: `src/app/admin/contact/contact-client.tsx`

- [ ] **Step 1: Create server action for admin contact operations**

Create `src/app/admin/contact/actions.ts`:

```ts
'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/db'

export async function markAsRead(id: string): Promise<{ success: true } | { error: string }> {
  await prisma.contactSubmission.update({
    where: { id },
    data: { read: true },
  })
  revalidatePath('/admin/contact')
  return { success: true }
}

export async function markAsUnread(id: string): Promise<{ success: true } | { error: string }> {
  await prisma.contactSubmission.update({
    where: { id },
    data: { read: false },
  })
  revalidatePath('/admin/contact')
  return { success: true }
}

export async function deleteSubmission(id: string): Promise<{ success: true } | { error: string }> {
  await prisma.contactSubmission.delete({ where: { id } })
  revalidatePath('/admin/contact')
  return { success: true }
}
```

- [ ] **Step 2: Create client component for contact list**

Create `src/app/admin/contact/contact-client.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { Mail, MailOpen, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { markAsRead, markAsUnread, deleteSubmission } from './actions'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { cn } from '@/lib/utils'

interface Submission {
  id: string
  name: string
  email: string
  phone: string
  message: string
  clinicName: string | null
  read: boolean
  createdAt: Date
}

export function ContactList({ submissions }: { submissions: Submission[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  function toggle(id: string) {
    if (expandedId === id) {
      setExpandedId(null)
    } else {
      setExpandedId(id)
      // Auto-mark as read when expanded
      const sub = submissions.find((s) => s.id === id)
      if (sub && !sub.read) {
        markAsRead(id)
      }
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    await deleteSubmission(deleteId)
    setDeleteId(null)
    setExpandedId(null)
  }

  if (submissions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200/60 bg-white p-12 text-center" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
        <Mail className="mx-auto text-slate-300" size={40} />
        <h3 className="mt-4 text-lg font-semibold text-slate-900">No submissions yet</h3>
        <p className="mt-1 text-[14px] text-slate-500">Contact form submissions will appear here.</p>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-3">
        {submissions.map((sub) => {
          const isExpanded = expandedId === sub.id
          return (
            <div
              key={sub.id}
              className={cn(
                'rounded-2xl border bg-white transition-all',
                sub.read ? 'border-slate-200/60' : 'border-indigo-200 bg-indigo-50/30'
              )}
              style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
            >
              <button
                onClick={() => toggle(sub.id)}
                className="flex w-full items-center gap-3 px-5 py-4 text-left"
              >
                {sub.read ? (
                  <MailOpen className="shrink-0 text-slate-400" size={18} />
                ) : (
                  <Mail className="shrink-0 text-indigo-500" size={18} />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn('text-[14px] truncate', sub.read ? 'font-medium text-slate-700' : 'font-semibold text-slate-900')}>
                      {sub.name}
                    </span>
                    {sub.clinicName && (
                      <span className="text-[12px] text-slate-400 truncate hidden sm:inline">
                        {sub.clinicName}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-slate-500 truncate mt-0.5">{sub.message}</p>
                </div>
                <span className="text-[12px] text-slate-400 shrink-0 hidden sm:block">
                  {new Date(sub.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                {isExpanded ? <ChevronUp size={16} className="text-slate-400 shrink-0" /> : <ChevronDown size={16} className="text-slate-400 shrink-0" />}
              </button>

              {isExpanded && (
                <div className="border-t border-slate-100 px-5 py-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Email</span>
                      <p className="text-[14px] text-slate-700 mt-0.5">
                        <a href={`mailto:${sub.email}`} className="text-teal-600 hover:text-teal-700">{sub.email}</a>
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Phone</span>
                      <p className="text-[14px] text-slate-700 mt-0.5">
                        <a href={`tel:${sub.phone}`} className="text-teal-600 hover:text-teal-700">{sub.phone}</a>
                      </p>
                    </div>
                    {sub.clinicName && (
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Clinic</span>
                        <p className="text-[14px] text-slate-700 mt-0.5">{sub.clinicName}</p>
                      </div>
                    )}
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Message</span>
                    <p className="text-[14px] text-slate-700 mt-1 leading-relaxed whitespace-pre-wrap">{sub.message}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => sub.read ? markAsUnread(sub.id) : markAsRead(sub.id)}
                      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
                    >
                      {sub.read ? <Mail size={14} /> : <MailOpen size={14} />}
                      {sub.read ? 'Mark unread' : 'Mark read'}
                    </button>
                    <button
                      onClick={() => setDeleteId(sub.id)}
                      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Submission"
        description="This will permanently delete this contact submission. This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
      />
    </>
  )
}
```

- [ ] **Step 3: Create the admin contact page**

Create `src/app/admin/contact/page.tsx`:

```tsx
import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { PageHeader } from '@/components/page-header'
import { ContactList } from './contact-client'

export const metadata: Metadata = { title: 'Contact Submissions' }

export default async function AdminContactPage() {
  const submissions = await prisma.contactSubmission.findMany({
    orderBy: { createdAt: 'desc' },
  })

  const unreadCount = submissions.filter((s) => !s.read).length

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Contact Submissions"
        description={`${submissions.length} total${unreadCount > 0 ? ` \u00b7 ${unreadCount} unread` : ''}`}
      />
      <ContactList submissions={submissions} />
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/admin/contact/
git commit -m "feat: admin contact submissions page with read/delete"
```
