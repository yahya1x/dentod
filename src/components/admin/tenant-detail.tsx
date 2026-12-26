'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ExternalLink, Users, UserRound, CalendarDays } from 'lucide-react'
import { toast } from 'sonner'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatCard } from '@/components/stat-card'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { TenantSettingsForm } from '@/components/admin/tenant-settings-form'
import { toggleTenantStatus, deleteTenant } from '@/app/admin/tenants/actions'
import { cn } from '@/lib/utils'

interface Package {
  id: string
  name: string
  modules: { module: { name: string; key: string } }[]
}

interface TenantDetailProps {
  tenant: {
    id: string
    name: string
    subdomain: string
    active: boolean
    createdAt: Date
    packageId: string
    primaryColor: string
    secondaryColor: string
    defaultMode: string
    isMultiDoctor: boolean
    bookingFlow: string
    reminderHoursBefore: number
    logoUrl: string | null
    package: Package
  }
  stats: {
    users: number
    patients: number
    appointments: number
  }
  packages: { id: string; name: string }[]
}

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function TenantDetail({ tenant, stats, packages }: TenantDetailProps) {
  const router = useRouter()

  // Status toggle
  const [deactivateOpen, setDeactivateOpen] = useState(false)
  const [statusPending, startStatusTransition] = useTransition()

  // Delete
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePending, startDeleteTransition] = useTransition()

  function handleActivate() {
    startStatusTransition(async () => {
      const result = await toggleTenantStatus(tenant.id, true)
      if ('error' in result) {
        toast.error(result.error)
      } else {
        toast.success('Tenant activated')
      }
    })
  }

  function handleDeactivateConfirm() {
    startStatusTransition(async () => {
      const result = await toggleTenantStatus(tenant.id, false)
      setDeactivateOpen(false)
      if ('error' in result) {
        toast.error(result.error)
      } else {
        toast.success('Tenant deactivated')
      }
    })
  }

  function handleDeleteConfirm() {
    startDeleteTransition(async () => {
      const result = await deleteTenant(tenant.id)
      setDeleteOpen(false)
      if ('error' in result) {
        toast.error(result.error)
      } else {
        toast.success('Tenant deleted')
        router.push('/admin/tenants')
      }
    })
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Back link */}
      <div>
        <Link
          href="/admin/tenants"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          &larr; Back to Tenants
        </Link>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {tenant.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tenant.logoUrl}
              alt={tenant.name}
              className="w-10 h-10 rounded-lg object-contain border border-border"
            />
          ) : (
            <div
              className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-lg text-white text-sm font-semibold"
              style={{ backgroundColor: tenant.primaryColor }}
            >
              {tenant.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold text-foreground leading-tight truncate">
              {tenant.name}
            </h1>
            <p className="text-sm text-muted-foreground font-mono">
              {tenant.subdomain}.dentod.com
            </p>
          </div>
        </div>
        <Badge
          className={cn(
            'flex-shrink-0',
            tenant.active
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
          )}
        >
          {tenant.active ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
          <TabsTrigger value="danger">Danger Zone</TabsTrigger>
        </TabsList>

        {/* ── Tab 1: Overview ── */}
        <TabsContent value="overview" className="mt-4 space-y-6">
          {/* Info card */}
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Clinic Info</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    Clinic Name
                  </dt>
                  <dd className="text-foreground font-medium">{tenant.name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    Subdomain
                  </dt>
                  <dd>
                    <a
                      href={`https://${tenant.subdomain}.dentod.com`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
                    >
                      {tenant.subdomain}.dentod.com
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    Package
                  </dt>
                  <dd>
                    <Badge variant="secondary">{tenant.package.name}</Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    Status
                  </dt>
                  <dd>
                    <Badge
                      className={cn(
                        tenant.active
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                      )}
                    >
                      {tenant.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    Created
                  </dt>
                  <dd className="text-foreground">{formatDate(tenant.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    Modules
                  </dt>
                  <dd className="flex flex-wrap gap-1">
                    {tenant.package.modules.length === 0 ? (
                      <span className="text-muted-foreground text-xs">None</span>
                    ) : (
                      tenant.package.modules.map((pm) => (
                        <Badge key={pm.module.key} variant="outline" className="text-xs">
                          {pm.module.name}
                        </Badge>
                      ))
                    )}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* Stats row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Users" value={stats.users} icon={Users} />
            <StatCard label="Patients" value={stats.patients} icon={UserRound} />
            <StatCard label="Appointments" value={stats.appointments} icon={CalendarDays} />
          </div>

          {/* Branding preview */}
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Branding</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex items-start gap-6 flex-wrap">
                {/* Logo */}
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Logo
                  </p>
                  {tenant.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tenant.logoUrl}
                      alt="Logo"
                      className="w-16 h-16 rounded-lg object-contain border border-border p-1"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-lg border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground">
                      None
                    </div>
                  )}
                </div>

                {/* Colors */}
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Colors
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="w-6 h-6 rounded border border-border"
                        style={{ backgroundColor: tenant.primaryColor }}
                      />
                      <span className="text-xs font-mono text-muted-foreground">
                        {tenant.primaryColor}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="w-6 h-6 rounded border border-border"
                        style={{ backgroundColor: tenant.secondaryColor }}
                      />
                      <span className="text-xs font-mono text-muted-foreground">
                        {tenant.secondaryColor}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mode */}
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Default Mode
                  </p>
                  <Badge variant="outline" className="capitalize">
                    {tenant.defaultMode}
                  </Badge>
                </div>
              </div>

              {/* Mini preview card */}
              <div
                className="rounded-lg border border-border p-4 max-w-xs"
                style={{
                  backgroundColor: tenant.defaultMode === 'dark' ? '#1a1a2e' : '#ffffff',
                  color: tenant.defaultMode === 'dark' ? '#e2e8f0' : '#1e293b',
                }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-6 h-6 rounded flex items-center justify-center text-white text-xs font-bold"
                    style={{ backgroundColor: tenant.primaryColor }}
                  >
                    {tenant.name.slice(0, 1).toUpperCase()}
                  </div>
                  <span className="text-sm font-semibold">{tenant.name}</span>
                </div>
                <div className="space-y-1.5">
                  <div
                    className="h-2 rounded-full w-3/4"
                    style={{ backgroundColor: tenant.primaryColor, opacity: 0.8 }}
                  />
                  <div
                    className="h-2 rounded-full w-1/2"
                    style={{ backgroundColor: tenant.secondaryColor, opacity: 0.6 }}
                  />
                  <div
                    className="h-2 rounded-full w-2/3"
                    style={{
                      backgroundColor:
                        tenant.defaultMode === 'dark' ? '#334155' : '#e2e8f0',
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Tab 2: Settings ── */}
        <TabsContent value="settings" className="mt-4">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Clinic Settings</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <TenantSettingsForm tenant={tenant} packages={packages} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Tab 3: Danger Zone ── */}
        <TabsContent value="danger" className="mt-4">
          <div className="rounded-xl border-2 border-destructive/40 p-6 space-y-6">
            <h2 className="text-base font-semibold text-destructive">Danger Zone</h2>

            {/* Activate / Deactivate */}
            <div className="flex items-start justify-between gap-4 pb-6 border-b border-border">
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  {tenant.active ? 'Deactivate Tenant' : 'Activate Tenant'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tenant.active
                    ? 'Suspend access for all staff and patients at this clinic.'
                    : 'Re-enable access for this clinic.'}
                </p>
              </div>
              {tenant.active ? (
                <button
                  type="button"
                  disabled={statusPending}
                  onClick={() => setDeactivateOpen(true)}
                  className="flex-shrink-0 inline-flex items-center justify-center h-8 px-3 rounded-lg text-sm font-medium border border-destructive/50 text-destructive hover:bg-destructive/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Deactivate
                </button>
              ) : (
                <button
                  type="button"
                  disabled={statusPending}
                  onClick={handleActivate}
                  className="flex-shrink-0 inline-flex items-center justify-center gap-2 h-8 px-3 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-600/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {statusPending && (
                    <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  )}
                  Activate
                </button>
              )}
            </div>

            {/* Delete */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-destructive">Delete Tenant</p>
                <p className="text-xs text-muted-foreground">
                  Permanently delete this tenant and all associated data. This action cannot be
                  undone.
                </p>
              </div>
              <button
                type="button"
                disabled={deletePending}
                onClick={() => setDeleteOpen(true)}
                className="flex-shrink-0 inline-flex items-center justify-center h-8 px-3 rounded-lg text-sm font-medium bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Deactivate confirm dialog */}
      <ConfirmDialog
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="Deactivate Tenant"
        description="Deactivating will prevent all staff and patients from accessing this clinic. You can reactivate it at any time."
        confirmText="Deactivate"
        variant="destructive"
        loading={statusPending}
        onConfirm={handleDeactivateConfirm}
      />

      {/* Delete confirm dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Tenant"
        description="This will permanently delete the tenant, all its data, and drop its database schema. This action cannot be undone."
        confirmText="Delete Tenant"
        variant="destructive"
        loading={deletePending}
        requireConfirmation={tenant.name}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  )
}
