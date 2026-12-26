'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Package, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/page-header'
import { DataTable, Column } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { deletePackage } from './actions'

type PackageRow = {
  id: string
  name: string
  description: string | null
  createdAt: Date
  updatedAt: Date
  _count: {
    modules: number
    tenants: number
  }
}

interface PackagesClientProps {
  packages: PackageRow[]
}

export function PackagesClient({ packages }: PackagesClientProps) {
  const router = useRouter()
  const [deleteTarget, setDeleteTarget] = useState<PackageRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const result = await deletePackage(deleteTarget.id)
      if ('error' in result) {
        toast.error(result.error)
      } else {
        toast.success(`Package "${deleteTarget.name}" deleted.`)
        setDeleteTarget(null)
        router.refresh()
      }
    } finally {
      setDeleting(false)
    }
  }

  const columns: Column<PackageRow & Record<string, unknown>>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: 'modules',
      header: 'Modules',
      render: (row) => (
        <span className="text-muted-foreground">
          {row._count.modules} module{row._count.modules === 1 ? '' : 's'}
        </span>
      ),
    },
    {
      key: 'tenants',
      header: 'Tenants',
      render: (row) => (
        <span className="text-muted-foreground">{row._count.tenants}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'w-24',
      render: (row) => {
        const tenantCount = row._count.tenants
        const canDelete = tenantCount === 0
        return (
          <div className="flex items-center gap-1">
            <Link
              href={`/admin/packages/${row.id}/edit`}
              className="inline-flex items-center justify-center size-7 rounded-[min(var(--radius-md),12px)] text-sm font-medium transition-colors hover:bg-muted hover:text-foreground"
            >
              <Pencil className="w-4 h-4" />
            </Link>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger render={<span className="inline-flex" />}>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={!canDelete}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (canDelete) setDeleteTarget(row as unknown as PackageRow)
                    }}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                {!canDelete && (
                  <TooltipContent>
                    Reassign {tenantCount} tenant{tenantCount === 1 ? '' : 's'} before deleting
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          </div>
        )
      },
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Packages"
        description="Define feature bundles for your tenants"
        action={
          <Link
            href="/admin/packages/new"
            className="inline-flex items-center justify-center h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] font-medium bg-primary text-primary-foreground hover:bg-primary/80 transition-colors"
          >
            New Package
          </Link>
        }
      />

      <DataTable
        columns={columns}
        data={packages as unknown as (PackageRow & Record<string, unknown>)[]}
        searchKey="name"
        searchPlaceholder="Search packages..."
        emptyState={
          <EmptyState
            icon={Package}
            title="No packages yet"
            description="Create your first package to bundle modules for tenants."
            action={
              <Link
                href="/admin/packages/new"
                className="inline-flex items-center justify-center h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] font-medium bg-primary text-primary-foreground hover:bg-primary/80 transition-colors"
              >
                New Package
              </Link>
            }
          />
        }
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This will permanently delete the package. This action cannot be undone."
        confirmText="Delete"
        variant="destructive"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  )
}
