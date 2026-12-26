'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Module } from '@/generated/prisma'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createModule, updateModule } from '@/app/admin/modules/actions'

interface ModuleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  module?: Module
  onSuccess: () => void
}

const emptyForm = {
  key: '',
  name: '',
  description: '',
  icon: '',
  category: '',
  sortOrder: '0',
}

export function ModuleDialog({ open, onOpenChange, module: mod, onSuccess }: ModuleDialogProps) {
  const isEditing = !!mod
  const router = useRouter()

  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      if (mod) {
        setForm({
          key: mod.key,
          name: mod.name,
          description: mod.description,
          icon: mod.icon ?? '',
          category: mod.category,
          sortOrder: String(mod.sortOrder),
        })
      } else {
        setForm(emptyForm)
      }
      setError(null)
    }
  }, [open, mod])

  function set(field: keyof typeof emptyForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.set('key', form.key)
    formData.set('name', form.name)
    formData.set('description', form.description)
    formData.set('icon', form.icon)
    formData.set('category', form.category)
    formData.set('sortOrder', form.sortOrder)

    const result = isEditing
      ? await updateModule(mod.id, formData)
      : await createModule(formData)

    setLoading(false)

    if ('error' in result) {
      setError(result.error)
      return
    }

    toast.success(isEditing ? 'Module updated' : 'Module created')
    onOpenChange(false)
    router.refresh()
    onSuccess()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Module' : 'Add Module'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="key">Key</Label>
            <Input
              id="key"
              value={form.key}
              onChange={(e) => set('key', e.target.value)}
              disabled={isEditing}
              placeholder="e.g. patient_records"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="Module name"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Describe what this module does"
              rows={3}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="icon">Icon (Lucide name, optional)</Label>
            <Input
              id="icon"
              value={form.icon}
              onChange={(e) => set('icon', e.target.value)}
              placeholder="e.g. Stethoscope"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="category">Category</Label>
            <Select value={form.category} onValueChange={(v) => set('category', v ?? '')}>
              <SelectTrigger id="category">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="core">Core</SelectItem>
                <SelectItem value="clinical">Clinical</SelectItem>
                <SelectItem value="billing">Billing</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sortOrder">Sort Order</Label>
            <Input
              id="sortOrder"
              type="number"
              value={form.sortOrder}
              onChange={(e) => set('sortOrder', e.target.value)}
              min={0}
            />
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (isEditing ? 'Saving…' : 'Creating…') : (isEditing ? 'Save Changes' : 'Create Module')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
