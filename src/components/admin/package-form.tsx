'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Module } from '@/generated/prisma'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { createPackage, updatePackage } from '@/app/admin/packages/actions'

interface PackageFormProps {
  modules: Module[]
  initialData?: {
    id: string
    name: string
    description: string
    moduleKeys: string[]
  }
}

const CATEGORY_LABELS: Record<string, string> = {
  core: 'Core',
  clinical: 'Clinical',
  billing: 'Billing',
}

export function PackageForm({ modules, initialData }: PackageFormProps) {
  const router = useRouter()
  const isEdit = Boolean(initialData)

  const [name, setName] = useState(initialData?.name ?? '')
  const [description, setDescription] = useState(initialData?.description ?? '')
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(
    new Set(initialData?.moduleKeys ?? [])
  )
  const [saving, setSaving] = useState(false)

  function toggleModule(key: string) {
    setSelectedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  // Group modules by category
  const grouped = modules.reduce<Record<string, Module[]>>((acc, mod) => {
    const cat = mod.category
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(mod)
    return acc
  }, {})

  const categoryOrder = ['core', 'clinical', 'billing']
  const sortedCategories = categoryOrder.filter((c) => grouped[c]?.length > 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const data = {
      name: name.trim(),
      description: description.trim() || undefined,
      moduleKeys: Array.from(selectedKeys),
    }

    try {
      const result = isEdit
        ? await updatePackage(initialData!.id, data)
        : await createPackage(data)

      if ('error' in result) {
        toast.error(result.error)
      } else {
        toast.success(isEdit ? 'Package updated.' : 'Package created.')
        router.push('/admin/packages')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isEdit ? 'Edit Package' : 'New Package'}
        description={isEdit ? `Editing "${initialData!.name}"` : 'Create a new feature bundle'}
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Package Details */}
        <div className="bg-background border border-border rounded-lg p-6 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-foreground">Package Details</h2>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pkg-name">Name</Label>
            <Input
              id="pkg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Starter, Pro, Enterprise"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pkg-description">Description</Label>
            <Input
              id="pkg-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
            />
          </div>
        </div>

        {/* Module Selection */}
        <div className="bg-background border border-border rounded-lg p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Module Selection</h2>
            <span className="text-xs text-muted-foreground">
              {selectedKeys.size} of {modules.length} modules selected
            </span>
          </div>

          <div className="flex flex-col gap-6">
            {sortedCategories.map((category) => (
              <div key={category} className="flex flex-col gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {CATEGORY_LABELS[category] ?? category}
                </p>
                <div className="flex flex-col divide-y divide-border border border-border rounded-lg overflow-hidden">
                  {grouped[category].map((mod) => (
                    <div
                      key={mod.key}
                      className="flex items-center justify-between gap-4 px-4 py-3 bg-background hover:bg-muted/30 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">{mod.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{mod.description}</p>
                      </div>
                      <Switch
                        checked={selectedKeys.has(mod.key)}
                        onCheckedChange={() => toggleModule(mod.key)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {modules.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No modules available. Add modules first.
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={saving}>
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                {isEdit ? 'Saving...' : 'Creating...'}
              </span>
            ) : isEdit ? (
              'Save Package'
            ) : (
              'Create Package'
            )}
          </Button>
          <Link
            href="/admin/packages"
            className="inline-flex items-center justify-center h-8 gap-1.5 px-2.5 rounded-lg text-sm font-medium transition-colors hover:bg-muted hover:text-foreground"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}
