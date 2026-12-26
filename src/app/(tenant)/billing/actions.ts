'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface InvoiceRow {
  id: string
  invoice_number: string
  patient_id: string
  patient_name: string
  appointment_id: string | null
  status: string
  display_status: string
  subtotal: number
  discount: number
  tax: number
  total: number
  notes: string | null
  due_date: string | null
  issued_at: string
  created_at: string
  paid_amount: number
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

export interface InvoiceDetailRow extends InvoiceRow {
  patient_email: string | null
  patient_phone: string | null
  items: InvoiceItemRow[]
  payments: PaymentRow[]
}

export interface ServiceOption {
  id: string
  name: string
  price: number
}

async function getAuthorizedTenant() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'billing')
  return { session, tenant }
}

export async function getInvoices(statusFilter?: string): Promise<InvoiceRow[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  const whereClause = statusFilter && statusFilter !== 'all'
    ? `AND CASE WHEN i.status = 'sent' AND i.due_date < CURRENT_DATE THEN 'overdue' ELSE i.status END = $1`
    : ''

  const query = `
    SELECT
      i.id,
      i.invoice_number,
      i.patient_id,
      p.full_name AS patient_name,
      i.appointment_id,
      i.status,
      CASE WHEN i.status = 'sent' AND i.due_date < CURRENT_DATE THEN 'overdue' ELSE i.status END AS display_status,
      i.subtotal::float AS subtotal,
      i.discount::float AS discount,
      i.tax::float AS tax,
      i.total::float AS total,
      i.notes,
      i.due_date,
      i.issued_at,
      i.created_at,
      COALESCE((SELECT SUM(py.amount) FROM "${schema}".payments py WHERE py.invoice_id = i.id), 0)::float AS paid_amount
    FROM "${schema}".invoices i
    LEFT JOIN "${schema}".patients p ON p.id = i.patient_id
    WHERE true ${whereClause}
    ORDER BY i.issued_at DESC
  `

  const rows = statusFilter && statusFilter !== 'all'
    ? await prisma.$queryRawUnsafe<InvoiceRow[]>(query, statusFilter)
    : await prisma.$queryRawUnsafe<InvoiceRow[]>(query)

  return rows
}

export async function getNextInvoiceNumber(schema: string): Promise<string> {
  const now = new Date()
  const yyyymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
  const prefix = `INV-${yyyymm}-`

  const rows = await prisma.$queryRawUnsafe<[{ max_num: string | null }]>(
    `SELECT MAX(invoice_number) AS max_num
     FROM "${schema}".invoices
     WHERE invoice_number LIKE $1`,
    `${prefix}%`,
  )

  const maxNum = rows[0]?.max_num
  let nextSeq = 1
  if (maxNum) {
    const parts = maxNum.split('-')
    const last = parseInt(parts[parts.length - 1], 10)
    if (!isNaN(last)) nextSeq = last + 1
  }

  return `${prefix}${String(nextSeq).padStart(3, '0')}`
}

export async function getServicesForInvoice(): Promise<ServiceOption[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<ServiceOption[]>(
    `SELECT id, name, price::float AS price
     FROM "${schema}".services
     WHERE is_active = true
     ORDER BY name`,
  )
  return rows
}

export interface CreateInvoiceInput {
  patientId: string
  appointmentId: string | null
  items: { description: string; serviceId: string | null; quantity: number; unitPrice: number }[]
  discount: number
  tax: number
  notes: string | null
  dueDate: string | null
  status: 'draft' | 'sent'
}

export async function createInvoice(input: CreateInvoiceInput): Promise<string> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!input.patientId) throw new Error('Patient is required')
  if (!input.items.length) throw new Error('At least one line item is required')

  const invoiceNumber = await getNextInvoiceNumber(schema)

  const subtotal = input.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
  const total = subtotal - input.discount + input.tax

  const invoiceRows = await prisma.$queryRawUnsafe<[{ id: string }]>(
    `INSERT INTO "${schema}".invoices
       (patient_id, appointment_id, invoice_number, status, subtotal, discount, tax, total, notes, due_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    input.patientId,
    input.appointmentId || null,
    invoiceNumber,
    input.status,
    subtotal,
    input.discount,
    input.tax,
    total,
    input.notes || null,
    input.dueDate || null,
  )

  const invoiceId = invoiceRows[0].id

  for (const item of input.items) {
    const lineTotal = item.quantity * item.unitPrice
    await prisma.$executeRawUnsafe(
      `INSERT INTO "${schema}".invoice_items
         (invoice_id, service_id, description, quantity, unit_price, total)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      invoiceId,
      item.serviceId || null,
      item.description,
      item.quantity,
      item.unitPrice,
      lineTotal,
    )
  }

  revalidatePath('/billing')
  return invoiceId
}

export async function getInvoiceDetail(invoiceId: string): Promise<InvoiceDetailRow | null> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!invoiceId || typeof invoiceId !== 'string') throw new Error('Invalid invoice ID')

  const rows = await prisma.$queryRawUnsafe<(InvoiceRow & { patient_email: string | null; patient_phone: string | null })[]>(
    `SELECT
      i.id, i.invoice_number, i.patient_id,
      p.full_name AS patient_name,
      p.email AS patient_email,
      p.phone AS patient_phone,
      i.appointment_id, i.status,
      CASE WHEN i.status = 'sent' AND i.due_date < CURRENT_DATE THEN 'overdue' ELSE i.status END AS display_status,
      i.subtotal::float AS subtotal,
      i.discount::float AS discount,
      i.tax::float AS tax,
      i.total::float AS total,
      i.notes, i.due_date, i.issued_at, i.created_at,
      COALESCE((SELECT SUM(py.amount) FROM "${schema}".payments py WHERE py.invoice_id = i.id), 0)::float AS paid_amount
    FROM "${schema}".invoices i
    LEFT JOIN "${schema}".patients p ON p.id = i.patient_id
    WHERE i.id = $1
    LIMIT 1`,
    invoiceId,
  )

  if (!rows[0]) return null

  const items = await prisma.$queryRawUnsafe<InvoiceItemRow[]>(
    `SELECT id, invoice_id, service_id, description, quantity::int AS quantity,
            unit_price::float AS unit_price, total::float AS total
     FROM "${schema}".invoice_items
     WHERE invoice_id = $1
     ORDER BY created_at`,
    invoiceId,
  )

  const payments = await prisma.$queryRawUnsafe<PaymentRow[]>(
    `SELECT id, invoice_id, amount::float AS amount, method, reference, notes, paid_at
     FROM "${schema}".payments
     WHERE invoice_id = $1
     ORDER BY paid_at`,
    invoiceId,
  )

  return { ...rows[0], items, payments }
}

export async function recordPayment(
  invoiceId: string,
  amount: number,
  method: string,
  reference: string | null,
  notes: string | null,
  paidAt: string,
): Promise<void> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!invoiceId || typeof invoiceId !== 'string') throw new Error('Invalid invoice ID')
  if (!amount || amount <= 0) throw new Error('Amount must be positive')

  const ALLOWED_METHODS = ['cash', 'card', 'bank_transfer', 'insurance']
  if (!ALLOWED_METHODS.includes(method)) throw new Error('Invalid payment method')

  await prisma.$executeRawUnsafe(
    `INSERT INTO "${schema}".payments (invoice_id, amount, method, reference, notes, paid_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    invoiceId,
    amount,
    method,
    reference || null,
    notes || null,
    paidAt,
  )

  // Recalculate status
  const totals = await prisma.$queryRawUnsafe<[{ invoice_total: number; paid_sum: number }]>(
    `SELECT
       i.total::float AS invoice_total,
       COALESCE(SUM(py.amount), 0)::float AS paid_sum
     FROM "${schema}".invoices i
     LEFT JOIN "${schema}".payments py ON py.invoice_id = i.id
     WHERE i.id = $1
     GROUP BY i.total`,
    invoiceId,
  )

  if (totals[0]) {
    const { invoice_total, paid_sum } = totals[0]
    let newStatus: string
    if (paid_sum >= invoice_total) {
      newStatus = 'paid'
    } else if (paid_sum > 0) {
      newStatus = 'partially_paid'
    } else {
      newStatus = 'sent'
    }

    await prisma.$executeRawUnsafe(
      `UPDATE "${schema}".invoices SET status = $2, updated_at = now() WHERE id = $1`,
      invoiceId,
      newStatus,
    )
  }

  revalidatePath('/billing')
  revalidatePath(`/billing/${invoiceId}`)
}

export async function updateInvoiceStatus(invoiceId: string, status: string): Promise<void> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!invoiceId || typeof invoiceId !== 'string') throw new Error('Invalid invoice ID')
  const ALLOWED = ['draft', 'sent', 'partially_paid', 'paid']
  if (!ALLOWED.includes(status)) throw new Error('Invalid status')

  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".invoices SET status = $2, updated_at = now() WHERE id = $1`,
    invoiceId,
    status,
  )

  revalidatePath('/billing')
  revalidatePath(`/billing/${invoiceId}`)
}

export async function getPatientInvoices(patientId: string): Promise<InvoiceRow[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  if (!patientId || typeof patientId !== 'string') throw new Error('Invalid patient ID')

  const rows = await prisma.$queryRawUnsafe<InvoiceRow[]>(
    `SELECT
      i.id, i.invoice_number, i.patient_id,
      p.full_name AS patient_name,
      i.appointment_id, i.status,
      CASE WHEN i.status = 'sent' AND i.due_date < CURRENT_DATE THEN 'overdue' ELSE i.status END AS display_status,
      i.subtotal::float AS subtotal,
      i.discount::float AS discount,
      i.tax::float AS tax,
      i.total::float AS total,
      i.notes, i.due_date, i.issued_at, i.created_at,
      COALESCE((SELECT SUM(py.amount) FROM "${schema}".payments py WHERE py.invoice_id = i.id), 0)::float AS paid_amount
    FROM "${schema}".invoices i
    LEFT JOIN "${schema}".patients p ON p.id = i.patient_id
    WHERE i.patient_id = $1
    ORDER BY i.issued_at DESC`,
    patientId,
  )
  return rows
}
