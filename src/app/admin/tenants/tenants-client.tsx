'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Building2, Search } from 'lucide-react'
import { PageHeader } from '@/components/page-header'
import { EmptyState } from '@/components/empty-state'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

type TenantRow = {
  id: string
  name: string
  subdomain: string
  active: boolean
  createdAt: Date
  package: {
    id: string
    name: string
  }
}

interface TenantsClientProps {
  tenants: TenantRow[]
  packages: { id: string; name: string }[]
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function TenantsClient({ tenants, packages }: TenantsClientProps) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [packageFilter, setPackageFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

  const filtered = useMemo(() => {
    let result = tenants

    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.subdomain.toLowerCase().includes(q)
      )
    }

    if (packageFilter !== 'all') {
      result = result.filter((t) => t.package.id === packageFilter)
    }

    if (statusFilter !== 'all') {
      result = result.filter((t) =>
        statusFilter === 'active' ? t.active : !t.active
      )
    }

    return result
  }, [tenants, search, packageFilter, statusFilter])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tenants"
        description="Manage your dental clinics"
        action={
          <Link
            href="/admin/tenants/new"
            className="inline-flex items-center justify-center h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] font-medium bg-primary text-primary-foreground hover:bg-primary/80 transition-colors"
          >
            New Tenant
          </Link>
        }
      />

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tenants..."
            className="pl-9 h-9 text-sm"
          />
        </div>

        <select
          value={packageFilter}
          onChange={(e) => setPackageFilter(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All Packages</option>
          {packages.map((pkg) => (
            <option key={pkg.id} value={pkg.id}>
              {pkg.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
          className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Tenant
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Subdomain
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Package
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Created
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="p-0">
                  <EmptyState
                    icon={Building2}
                    title={search || packageFilter !== 'all' || statusFilter !== 'all' ? 'No matches found' : 'No tenants yet'}
                    description={
                      search || packageFilter !== 'all' || statusFilter !== 'all'
                        ? 'Try adjusting your filters.'
                        : 'Create your first dental clinic to get started.'
                    }
                    action={
                      !search && packageFilter === 'all' && statusFilter === 'all' ? (
                        <Link
                          href="/admin/tenants/new"
                          className="inline-flex items-center justify-center h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] font-medium bg-primary text-primary-foreground hover:bg-primary/80 transition-colors"
                        >
                          New Tenant
                        </Link>
                      ) : undefined
                    }
                  />
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((tenant) => (
                <TableRow
                  key={tenant.id}
                  onClick={() => router.push(`/admin/tenants/${tenant.id}`)}
                  className="cursor-pointer transition-colors hover:bg-muted/50"
                >
                  <TableCell className="text-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold">
                        {getInitials(tenant.name)}
                      </div>
                      <span className="font-medium">{tenant.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    <span className="text-muted-foreground font-mono text-xs">
                      {tenant.subdomain}.dentod.com
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">
                    <Badge variant="secondary">{tenant.package.name}</Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    <Badge
                      className={cn(
                        tenant.active
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                      )}
                    >
                      {tenant.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(tenant.createdAt)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
