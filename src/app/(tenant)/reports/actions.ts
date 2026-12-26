'use server'

import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule, requireRole } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface MonthlyRevenueData {
  total_revenue: number
  by_service: { service_name: string; total: number; count: number }[]
  by_doctor: { doctor_name: string; total: number; count: number }[]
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

export interface AgingBucket {
  label: string
  invoices: AgingInvoice[]
  total: number
}

export interface InsuranceClaim {
  id: string
  invoice_number: string
  patient_name: string
  total: number
  insurance_amount: number
  status: string
  display_status: string
  issued_at: string
}

async function getAuthorizedTenant() {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'financial_reports')
  requireRole(session.user.role, ['clinic_admin', 'billing_staff'])
  return { session, tenant }
}

export async function getMonthlyRevenue(year: number, month: number): Promise<MonthlyRevenueData> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  // Date range: first day to last day of month
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`
  const endDate = new Date(year, month, 1).toISOString().slice(0, 10) // first day of next month

  // Total revenue = sum of payments in this month
  const totalRows = await prisma.$queryRawUnsafe<[{ total: number }]>(
    `SELECT COALESCE(SUM(py.amount), 0)::float AS total
     FROM "${schema}".payments py
     WHERE py.paid_at >= $1 AND py.paid_at < $2`,
    startDate,
    endDate,
  )
  const total_revenue = totalRows[0]?.total ?? 0

  // By service: join payments -> invoices -> invoice_items -> services
  // Revenue per service = proportional to item totals (approximate by service)
  const byServiceRows = await prisma.$queryRawUnsafe<{ service_name: string; total: number; count: number }[]>(
    `SELECT
       COALESCE(s.name, 'Unspecified') AS service_name,
       SUM(ii.total)::float AS total,
       COUNT(DISTINCT i.id)::int AS count
     FROM "${schema}".payments py
     JOIN "${schema}".invoices i ON i.id = py.invoice_id
     JOIN "${schema}".invoice_items ii ON ii.invoice_id = i.id
     LEFT JOIN "${schema}".services s ON s.id = ii.service_id
     WHERE py.paid_at >= $1 AND py.paid_at < $2
     GROUP BY COALESCE(s.name, 'Unspecified')
     ORDER BY total DESC`,
    startDate,
    endDate,
  )

  // By doctor: join payments -> invoices -> appointments -> doctor
  const byDoctorRows = await prisma.$queryRawUnsafe<{ doctor_name: string; total: number; count: number }[]>(
    `SELECT
       COALESCE(u.name, 'Unassigned') AS doctor_name,
       SUM(py.amount)::float AS total,
       COUNT(DISTINCT i.id)::int AS count
     FROM "${schema}".payments py
     JOIN "${schema}".invoices i ON i.id = py.invoice_id
     LEFT JOIN "${schema}".appointments a ON a.id = i.appointment_id
     LEFT JOIN "${schema}".users u ON u.id = a.doctor_id
     WHERE py.paid_at >= $1 AND py.paid_at < $2
     GROUP BY COALESCE(u.name, 'Unassigned')
     ORDER BY total DESC`,
    startDate,
    endDate,
  )

  return {
    total_revenue,
    by_service: byServiceRows,
    by_doctor: byDoctorRows,
  }
}

export async function getAgingReport(): Promise<AgingBucket[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema

  const rows = await prisma.$queryRawUnsafe<(AgingInvoice & { days: number })[]>(
    `SELECT
       i.id,
       i.invoice_number,
       p.full_name AS patient_name,
       i.total::float AS total,
       COALESCE((SELECT SUM(py.amount) FROM "${schema}".payments py WHERE py.invoice_id = i.id), 0)::float AS paid_amount,
       (i.total - COALESCE((SELECT SUM(py.amount) FROM "${schema}".payments py WHERE py.invoice_id = i.id), 0))::float AS balance,
       EXTRACT(DAY FROM now() - COALESCE(i.due_date::timestamptz, i.issued_at))::int AS days_outstanding,
       i.due_date,
       i.issued_at
     FROM "${schema}".invoices i
     LEFT JOIN "${schema}".patients p ON p.id = i.patient_id
     WHERE i.status IN ('sent', 'partially_paid')
     ORDER BY days_outstanding DESC`,
  )

  const buckets: AgingBucket[] = [
    { label: 'Current (0-30 days)', invoices: [], total: 0 },
    { label: '31-60 days', invoices: [], total: 0 },
    { label: '61-90 days', invoices: [], total: 0 },
    { label: '90+ days', invoices: [], total: 0 },
  ]

  for (const row of rows) {
    const days = row.days_outstanding ?? 0
    const item: AgingInvoice = {
      id: row.id,
      invoice_number: row.invoice_number,
      patient_name: row.patient_name,
      total: row.total,
      paid_amount: row.paid_amount,
      balance: row.balance,
      days_outstanding: days,
      due_date: row.due_date,
      issued_at: row.issued_at,
    }

    let bucket: AgingBucket
    if (days <= 30) bucket = buckets[0]
    else if (days <= 60) bucket = buckets[1]
    else if (days <= 90) bucket = buckets[2]
    else bucket = buckets[3]

    bucket.invoices.push(item)
    bucket.total += item.balance
  }

  return buckets
}

export async function getInsuranceClaims(): Promise<InsuranceClaim[]> {
  const { tenant } = await getAuthorizedTenant()
  const schema = tenant.schema
  requireModule(tenant.modules, 'insurance')

  const rows = await prisma.$queryRawUnsafe<InsuranceClaim[]>(
    `SELECT
       i.id,
       i.invoice_number,
       p.full_name AS patient_name,
       i.total::float AS total,
       i.discount::float AS insurance_amount,
       i.status,
       CASE WHEN i.status = 'sent' AND i.due_date < CURRENT_DATE THEN 'overdue' ELSE i.status END AS display_status,
       i.issued_at
     FROM "${schema}".invoices i
     LEFT JOIN "${schema}".patients p ON p.id = i.patient_id
     WHERE i.discount > 0
     ORDER BY i.issued_at DESC`,
  )
  return rows
}
