import type { Metadata } from 'next'
import { Building2, CheckCircle, Package } from 'lucide-react'
import { prisma } from '@/lib/db'
import { PageHeader } from '@/components/page-header'
import { StatCard } from '@/components/stat-card'
import { RecentTenantsTable } from '@/components/admin/recent-tenants-table'

export const metadata: Metadata = { title: 'Admin Dashboard' }
import { QuickActions } from '@/components/admin/quick-actions'

export default async function DashboardPage() {
  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const [totalCount, activeCount, packages, thisMonthCount, recentTenants] =
    await Promise.all([
      prisma.tenant.count(),
      prisma.tenant.count({ where: { active: true } }),
      prisma.package.findMany({ select: { name: true } }),
      prisma.tenant.count({ where: { createdAt: { gte: startOfMonth } } }),
      prisma.tenant.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          subdomain: true,
          active: true,
          createdAt: true,
          package: { select: { name: true } },
        },
      }),
    ])

  const activePercent =
    totalCount === 0 ? 0 : Math.round((activeCount / totalCount) * 100)

  const packageNames =
    packages.length === 0
      ? 'None yet'
      : packages.map((p) => p.name).join(', ')

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Dashboard" description="Overview of your platform" />

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <StatCard
          label="Total Tenants"
          value={totalCount}
          context={`+${thisMonthCount} this month`}
          trend={thisMonthCount > 0 ? 'up' : 'neutral'}
          icon={Building2}
        />
        <StatCard
          label="Active Tenants"
          value={activeCount}
          context={`${activePercent}% of total`}
          trend={activePercent >= 80 ? 'up' : 'neutral'}
          icon={CheckCircle}
        />
        <StatCard
          label="Packages"
          value={packages.length}
          context={packageNames}
          icon={Package}
        />
      </div>

      {/* Recent tenants */}
      <RecentTenantsTable tenants={recentTenants} />

      {/* Quick actions */}
      <QuickActions />
    </div>
  )
}
