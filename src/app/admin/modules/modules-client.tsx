'use client'

import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Module } from '@/generated/prisma'
import { PageHeader } from '@/components/page-header'
import { DataTable, Column } from '@/components/data-table'
import { Button } from '@/components/ui/button'
import { ModuleDialog } from '@/components/admin/module-dialog'

const categoryStyles: Record<string, string> = {
  core: 'bg-blue-100 text-blue-700',
  clinical: 'bg-green-100 text-green-700',
  billing: 'bg-amber-100 text-amber-700',
}

interface ModulesClientProps {
  modules: Module[]
}

export function ModulesClient({ modules }: ModulesClientProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingModule, setEditingModule] = useState<Module | undefined>(undefined)

  function openCreate() {
    setEditingModule(undefined)
    setDialogOpen(true)
  }

  function openEdit(mod: Module) {
    setEditingModule(mod)
    setDialogOpen(true)
  }

  const columns: Column<Module & Record<string, unknown>>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: 'key',
      header: 'Key',
      render: (row) => (
        <span className="font-mono text-sm text-muted-foreground">{row.key}</span>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => {
        const cat = row.category as string
        const style = categoryStyles[cat] ?? 'bg-gray-100 text-gray-700'
        return (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${style}`}
          >
            {cat}
          </span>
        )
      },
    },
    {
      key: 'description',
      header: 'Description',
      render: (row) => {
        const desc = row.description as string
        return (
          <span className="text-muted-foreground">
            {desc.length > 60 ? desc.slice(0, 60) + '…' : desc}
          </span>
        )
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation()
            openEdit(row as unknown as Module)
          }}
        >
          <Pencil className="w-4 h-4" />
        </Button>
      ),
      className: 'w-16',
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Modules"
        description="Manage available feature modules"
        action={
          <Button onClick={openCreate} size="sm">
            Add Module
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={modules as unknown as (Module & Record<string, unknown>)[]}
        searchKey="name"
        searchPlaceholder="Search modules..."
      />

      <ModuleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        module={editingModule}
        onSuccess={() => {}}
      />
    </div>
  )
}
