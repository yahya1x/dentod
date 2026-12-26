'use client'

import Link from 'next/link'
import { Eye } from 'lucide-react'
import { DataTable } from '@/components/data-table'
import { Button, buttonVariants } from '@/components/ui/button'
import { PatientDialog } from './patient-dialog'
import type { PatientRow } from './actions'

interface PatientsClientProps {
  patients: PatientRow[]
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return 'Never'
  return new Date(dateStr).toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function PatientsClient({ patients }: PatientsClientProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Patients</h1>
          <p className="text-[14px] text-slate-400 font-medium mt-0.5">
            {patients.length} active patient{patients.length !== 1 ? 's' : ''}
          </p>
        </div>
        <PatientDialog />
      </div>

      <DataTable
        columns={[
          {
            key: 'full_name',
            header: 'Name',
            render: (row) => (
              <span className="font-medium text-slate-900">{row.full_name as string}</span>
            ),
          },
          {
            key: 'email',
            header: 'Email',
            render: (row) => (
              <span className="text-slate-600">{(row.email as string | null) ?? '—'}</span>
            ),
          },
          {
            key: 'phone',
            header: 'Phone',
            render: (row) => (
              <span className="text-slate-600">{(row.phone as string | null) ?? '—'}</span>
            ),
          },
          {
            key: 'last_visit',
            header: 'Last Visit',
            render: (row) => (
              <span className="text-slate-500 text-[13px]">
                {formatDate(row.last_visit as string | null)}
              </span>
            ),
          },
          {
            key: 'actions',
            header: '',
            className: 'w-16 text-right',
            render: (row) => (
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false} render={<Link href={`/patients/${row.id as string}`} />}
              >
                <Eye className="w-3.5 h-3.5" />
              </Button>
            ),
          },
        ]}
        data={patients as unknown as Record<string, unknown>[]}
        searchKey="full_name"
        searchPlaceholder="Search patients..."
      />
    </div>
  )
}
