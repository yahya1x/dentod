import { prisma } from '@/lib/db'

export interface DashboardStats {
  todayAppointments: number
  totalPatients: number
  pendingAppointments: number
  revenueThisMonth: number | null
}

export interface ScheduleRow {
  id: string
  starts_at: string
  ends_at: string
  status: string
  notes: string | null
  patient_name: string | null
  service_name: string | null
  doctor_name: string | null
}

export async function getDashboardStats(
  schema: string,
  modules: string[]
): Promise<DashboardStats> {
  const [todayRows, patientRows, pendingRows] = await Promise.all([
    prisma.$queryRawUnsafe<[{ count: string }]>(
      `SELECT COUNT(*) AS count FROM "${schema}".appointments
       WHERE starts_at::date = CURRENT_DATE AND status != 'cancelled'`
    ),
    prisma.$queryRawUnsafe<[{ count: string }]>(
      `SELECT COUNT(*) AS count FROM "${schema}".patients WHERE is_active = true`
    ),
    prisma.$queryRawUnsafe<[{ count: string }]>(
      `SELECT COUNT(*) AS count FROM "${schema}".appointments WHERE status = 'scheduled'`
    ),
  ])

  let revenueThisMonth: number | null = null
  if (modules.includes('billing')) {
    const revenueRows = await prisma.$queryRawUnsafe<[{ total: string }]>(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM "${schema}".payments
       WHERE paid_at >= date_trunc('month', CURRENT_DATE)`
    )
    revenueThisMonth = parseFloat(revenueRows[0]?.total ?? '0')
  }

  return {
    todayAppointments: parseInt(todayRows[0]?.count ?? '0', 10),
    totalPatients: parseInt(patientRows[0]?.count ?? '0', 10),
    pendingAppointments: parseInt(pendingRows[0]?.count ?? '0', 10),
    revenueThisMonth,
  }
}

export interface WeeklyTrend {
  day: string
  label: string
  count: number
}

export interface StatusBreakdown {
  status: string
  count: number
}

export interface TopService {
  name: string
  count: number
}

export async function getWeeklyTrend(schema: string): Promise<WeeklyTrend[]> {
  const rows = await prisma.$queryRawUnsafe<{ day: string; count: string }[]>(
    `SELECT d::date::text AS day, COALESCE(c.cnt, 0) AS count
     FROM generate_series(CURRENT_DATE - 6, CURRENT_DATE, '1 day') AS d
     LEFT JOIN (
       SELECT starts_at::date AS dt, COUNT(*) AS cnt
       FROM "${schema}".appointments
       WHERE starts_at::date >= CURRENT_DATE - 6
         AND status != 'cancelled'
       GROUP BY dt
     ) c ON c.dt = d::date
     ORDER BY d`
  )
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return rows.map((r) => ({
    day: r.day,
    label: dayNames[new Date(r.day + 'T00:00:00').getDay()],
    count: parseInt(String(r.count), 10),
  }))
}

export async function getStatusBreakdown(schema: string): Promise<StatusBreakdown[]> {
  const rows = await prisma.$queryRawUnsafe<{ status: string; count: string }[]>(
    `SELECT status, COUNT(*) AS count
     FROM "${schema}".appointments
     WHERE starts_at::date >= CURRENT_DATE - 30
     GROUP BY status
     ORDER BY count DESC`
  )
  return rows.map((r) => ({ status: r.status, count: parseInt(r.count, 10) }))
}

export async function getTopServices(schema: string): Promise<TopService[]> {
  const rows = await prisma.$queryRawUnsafe<{ name: string; count: string }[]>(
    `SELECT s.name, COUNT(*) AS count
     FROM "${schema}".appointments a
     JOIN "${schema}".services s ON s.id = a.service_id
     WHERE a.starts_at::date >= CURRENT_DATE - 30
     GROUP BY s.name
     ORDER BY count DESC
     LIMIT 5`
  )
  return rows.map((r) => ({ name: r.name, count: parseInt(r.count, 10) }))
}

export async function getTodaySchedule(schema: string): Promise<ScheduleRow[]> {
  const rows = await prisma.$queryRawUnsafe<ScheduleRow[]>(
    `SELECT
       a.id, a.starts_at, a.ends_at, a.status, a.notes,
       p.full_name AS patient_name,
       s.name AS service_name,
       u.name AS doctor_name
     FROM "${schema}".appointments a
     LEFT JOIN "${schema}".patients p ON p.id = a.patient_id
     LEFT JOIN "${schema}".services s ON s.id = a.service_id
     LEFT JOIN "${schema}".users u ON u.id = a.doctor_id
     WHERE a.starts_at::date = CURRENT_DATE
     ORDER BY a.starts_at`
  )
  return rows
}
