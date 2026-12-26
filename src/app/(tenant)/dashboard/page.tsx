import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  CalendarDays, Users, Clock, Receipt, Plus, UserPlus,
  CalendarCheck, TrendingUp, PieChart, Activity,
} from 'lucide-react'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { PageHeader } from '@/components/page-header'
import { StatCard } from '@/components/stat-card'
import { EmptyState } from '@/components/empty-state'
import { Button, buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DonutChart } from '@/components/charts/donut-chart'
import { AreaChart } from '@/components/charts/area-chart'
import { BarChart } from '@/components/charts/bar-chart'
import {
  getDashboardStats,
  getTodaySchedule,
  getWeeklyTrend,
  getStatusBreakdown,
  getTopServices,
} from './actions'

export const metadata: Metadata = { title: 'Dashboard' }

function statusBadge(status: string) {
  switch (status) {
    case 'scheduled':
      return (
        <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100">
          Scheduled
        </Badge>
      )
    case 'confirmed':
      return (
        <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">
          Confirmed
        </Badge>
      )
    case 'completed':
      return (
        <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">
          Completed
        </Badge>
      )
    case 'cancelled':
      return (
        <Badge className="bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-100">
          Cancelled
        </Badge>
      )
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

function formatTime(ts: string) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function ChartCard({
  title,
  icon: Icon,
  subtitle,
  children,
}: {
  title: string
  icon: React.ElementType
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden"
      style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)' }}
    >
      <div className="flex items-center gap-2 px-5 pt-5 pb-1">
        <Icon className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
        <h3 className="text-[13px] font-semibold text-slate-900">{title}</h3>
        {subtitle && (
          <span className="ml-auto text-[11px] text-slate-400 font-medium">{subtitle}</span>
        )}
      </div>
      <div className="px-5 pb-5 pt-3" style={{ minHeight: 180 }}>
        {children}
      </div>
    </div>
  )
}

export default async function TenantDashboard() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const tenant = await getTenantHeaders()
  const [stats, schedule, weeklyTrend, statusBreakdown, topServices] = await Promise.all([
    getDashboardStats(tenant.schema, tenant.modules),
    getTodaySchedule(tenant.schema),
    getWeeklyTrend(tenant.schema),
    getStatusBreakdown(tenant.schema),
    getTopServices(tenant.schema),
  ])

  const userName = session.user.name ?? 'there'
  const hasAppointments = tenant.modules.includes('booking_portal') || tenant.modules.includes('appointments')
  const hasBilling = tenant.modules.includes('billing')

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${userName}`}
      />

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Today's Appointments"
          value={stats.todayAppointments}
          icon={CalendarDays}
          context="Active today"
        />
        <StatCard
          label="Total Patients"
          value={stats.totalPatients}
          icon={Users}
          context="Active records"
        />
        <StatCard
          label="Pending"
          value={stats.pendingAppointments}
          icon={Clock}
          context="Awaiting confirmation"
        />
        <StatCard
          label="Revenue This Month"
          value={
            hasBilling && stats.revenueThisMonth !== null
              ? `$${stats.revenueThisMonth.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : 'N/A'
          }
          icon={Receipt}
          context={hasBilling ? 'Month to date' : 'Billing not enabled'}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <ChartCard
          title="Weekly Appointments"
          icon={TrendingUp}
          subtitle="Last 7 days"
        >
          <AreaChart data={weeklyTrend} color={tenant.primaryColor} />
        </ChartCard>

        <ChartCard
          title="Appointment Status"
          icon={PieChart}
          subtitle="Last 30 days"
        >
          <DonutChart data={statusBreakdown} />
        </ChartCard>

        <ChartCard
          title="Popular Services"
          icon={Activity}
          subtitle="Last 30 days"
        >
          <BarChart data={topServices} color={tenant.primaryColor} />
        </ChartCard>
      </div>

      {/* Quick actions */}
      {(hasAppointments || true) && (
        <div className="flex flex-wrap gap-3 mb-6 justify-end">
          {hasAppointments && (
            <Button nativeButton={false} render={<Link href="/appointments/new" />}>
              <Plus className="w-4 h-4" />
              New Appointment
            </Button>
          )}
          <Button variant="outline" nativeButton={false} render={<Link href="/patients/new" />}>
            <UserPlus className="w-4 h-4" />
            Add Patient
          </Button>
        </div>
      )}

      {/* Today's Schedule */}
      <div
        className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden"
        style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)' }}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
            <h2 className="text-[14px] font-semibold text-slate-900">Today&apos;s Schedule</h2>
          </div>
          <span className="text-[12px] text-slate-400 font-medium">
            {new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
          </span>
        </div>

        {schedule.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No appointments today"
            description="Enjoy the downtime or add a new appointment."
            action={
              hasAppointments ? (
                <Button size="sm" nativeButton={false} render={<Link href="/appointments/new" />}>
                  <Plus className="w-3.5 h-3.5" />
                  New Appointment
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {schedule.map((appt) => (
              <div
                key={appt.id}
                className="flex items-center gap-4 px-6 py-3.5 hover:bg-slate-50/60 transition-colors"
              >
                <div className="w-20 shrink-0 text-right">
                  <span className="text-[13px] font-semibold text-slate-700 tabular-nums">
                    {formatTime(appt.starts_at)}
                  </span>
                  <span className="block text-[11px] text-slate-400 tabular-nums">
                    {formatTime(appt.ends_at)}
                  </span>
                </div>
                <div className="w-px h-8 bg-slate-200 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-slate-900 truncate">
                    {appt.patient_name ?? 'Unknown Patient'}
                  </p>
                  <p className="text-[12px] text-slate-400 truncate">
                    {appt.service_name ?? 'General'}
                    {tenant.isMultiDoctor && appt.doctor_name ? ` · ${appt.doctor_name}` : ''}
                  </p>
                </div>
                <div className="shrink-0">
                  {statusBadge(appt.status)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
