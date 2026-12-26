'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Pencil, Trash2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { DataTable, type Column } from '@/components/data-table'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { ServiceDialog } from './service-dialog'
import {
  createService,
  updateService,
  deleteService,
  toggleServiceActive,
  type ServiceRow,
} from './actions'

interface ServicesClientProps {
  services: ServiceRow[]
}

function formatPrice(price: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)
}

export function ServicesClient({ services: initialServices }: ServicesClientProps) {
  const [services, setServices] = useState<ServiceRow[]>(initialServices)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<ServiceRow | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<ServiceRow | undefined>(undefined)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePending, startDeleteTransition] = useTransition()

  function openAdd() {
    setEditTarget(undefined)
    setDialogOpen(true)
  }

  function openEdit(service: ServiceRow) {
    setEditTarget(service)
    setDialogOpen(true)
  }

  function openDelete(service: ServiceRow) {
    setDeleteTarget(service)
    setDeleteOpen(true)
  }

  async function handleSave(formData: FormData) {
    if (editTarget) {
      await updateService(editTarget.id, formData)
      toast.success('Service updated')
    } else {
      await createService(formData)
      toast.success('Service created')
    }
    // Optimistic: refresh from server (page revalidates via revalidatePath)
    // For now just reload the list via a soft refresh
    window.location.reload()
  }

  function handleDelete() {
    if (!deleteTarget) return
    startDeleteTransition(async () => {
      try {
        await deleteService(deleteTarget.id)
        toast.success('Service deleted')
        setServices((prev) => prev.filter((s) => s.id !== deleteTarget.id))
        setDeleteOpen(false)
        setDeleteTarget(undefined)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete service')
      }
    })
  }

  async function handleToggleActive(service: ServiceRow, active: boolean) {
    try {
      await toggleServiceActive(service.id, active)
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, is_active: active } : s)),
      )
      toast.success(active ? 'Service activated' : 'Service deactivated')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update service')
    }
  }

  const columns: Column<ServiceRow>[] = [
    {
      key: 'name',
      header: 'Service',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span
            className="flex-shrink-0 w-3 h-3 rounded-full border border-white shadow-sm"
            style={{ backgroundColor: row.color ?? '#6366f1' }}
          />
          <span className="font-medium text-slate-800">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'duration_min',
      header: 'Duration',
      render: (row) => (
        <span className="text-slate-600">{row.duration_min} min</span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      render: (row) => (
        <span className="font-medium text-slate-800">{formatPrice(row.price)}</span>
      ),
    },
    {
      key: 'is_active',
      header: 'Active',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Switch
            checked={row.is_active}
            onCheckedChange={(checked) => handleToggleActive(row, checked)}
            aria-label={`Toggle ${row.name} active state`}
          />
          <Badge variant={row.is_active ? 'default' : 'secondary'} className={row.is_active ? 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : ''}>
            {row.is_active ? 'Active' : 'Inactive'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-24',
      render: (row) => (
        <div className="flex items-center gap-1 justify-end">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-slate-400 hover:text-slate-700"
            onClick={() => openEdit(row)}
            aria-label="Edit service"
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-slate-400 hover:text-destructive"
            onClick={() => openDelete(row)}
            aria-label="Delete service"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      {/* Header action */}
      <div className="flex justify-end mb-6">
        <Button onClick={openAdd} className="gap-1.5">
          <Plus className="w-4 h-4" />
          Add service
        </Button>
      </div>

      <DataTable
        columns={columns as unknown as Column<Record<string, unknown>>[]}
        data={services as unknown as Record<string, unknown>[]}
        searchKey="name"
        searchPlaceholder="Search services…"
        emptyState={
          <EmptyState
            title="No services yet"
            description="Add your first dental service to get started."
            action={
              <Button onClick={openAdd} className="gap-1.5">
                <Plus className="w-4 h-4" />
                Add service
              </Button>
            }
          />
        }
      />

      <ServiceDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        service={editTarget}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete service"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="destructive"
        loading={deletePending}
        onConfirm={handleDelete}
      />
    </>
  )
}
