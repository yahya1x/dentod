'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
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
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  HELP_ICON_NAMES,
  COLOR_THEMES,
  COLOR_THEME_KEYS,
  getHelpIcon,
  getColorTheme,
} from '@/components/help/help-theme'
import { cn } from '@/lib/utils'
import { createCategory, updateCategory } from '../actions'

export interface CategoryRow {
  id: string
  title: string
  description: string
  slug: string
  icon: string
  color: string
  order: number
  isActive: boolean
  articleCount: number
}

interface CategoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  category?: CategoryRow
}

const emptyForm = {
  title: '',
  description: '',
  icon: 'HelpCircle',
  color: 'indigo',
  order: '0',
  isActive: true,
}

export function CategoryDialog({
  open,
  onOpenChange,
  category,
}: CategoryDialogProps) {
  const isEditing = !!category
  const router = useRouter()
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setForm(
      category
        ? {
            title: category.title,
            description: category.description,
            icon: category.icon,
            color: category.color,
            order: String(category.order),
            isActive: category.isActive,
          }
        : emptyForm,
    )
  }, [open, category])

  function set<K extends keyof typeof emptyForm>(
    key: K,
    value: (typeof emptyForm)[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const fd = new FormData()
    fd.set('title', form.title)
    fd.set('description', form.description)
    fd.set('icon', form.icon)
    fd.set('color', form.color)
    fd.set('order', form.order)
    fd.set('isActive', String(form.isActive))

    const result = isEditing
      ? await updateCategory(category.id, fd)
      : await createCategory(fd)

    setLoading(false)
    if ('error' in result) {
      setError(result.error)
      return
    }
    toast.success(isEditing ? 'Category updated' : 'Category created')
    onOpenChange(false)
    router.refresh()
  }

  const PreviewIcon = getHelpIcon(form.icon)
  const previewTheme = getColorTheme(form.color)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Category' : 'Add Category'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cat-title">Title</Label>
            <Input
              id="cat-title"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="e.g. Getting Started"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cat-desc">Description</Label>
            <Textarea
              id="cat-desc"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Short summary shown on the category card"
              rows={2}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cat-icon">Icon</Label>
              <Select value={form.icon} onValueChange={(v) => set('icon', v ?? 'HelpCircle')}>
                <SelectTrigger id="cat-icon">
                  <SelectValue placeholder="Select icon">
                    {(value) => {
                      const Icon = getHelpIcon(value as string)
                      return (
                        <span className="flex items-center gap-2">
                          <Icon size={15} />
                          {value as string}
                        </span>
                      )
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {HELP_ICON_NAMES.map((name) => {
                    const Icon = getHelpIcon(name)
                    return (
                      <SelectItem key={name} value={name}>
                        <span className="flex items-center gap-2">
                          <Icon size={15} />
                          {name}
                        </span>
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cat-color">Color</Label>
              <Select value={form.color} onValueChange={(v) => set('color', v ?? 'indigo')}>
                <SelectTrigger id="cat-color">
                  <SelectValue placeholder="Select color">
                    {(value) => (
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            'h-3.5 w-3.5 rounded-full border',
                            getColorTheme(value as string).bg,
                            getColorTheme(value as string).border,
                          )}
                        />
                        {getColorTheme(value as string).label}
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {COLOR_THEME_KEYS.map((key) => (
                    <SelectItem key={key} value={key}>
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            'h-3.5 w-3.5 rounded-full',
                            COLOR_THEMES[key].bg,
                            COLOR_THEMES[key].border,
                            'border',
                          )}
                        />
                        {COLOR_THEMES[key].label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Preview */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
            <div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-lg',
                previewTheme.bg,
              )}
            >
              <PreviewIcon className={previewTheme.text} size={20} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-slate-800">
                {form.title || 'Category title'}
              </p>
              <p className="truncate text-[12px] text-slate-400">
                {form.description || 'Description preview'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 items-end gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cat-order">Sort order</Label>
              <Input
                id="cat-order"
                type="number"
                value={form.order}
                onChange={(e) => set('order', e.target.value)}
                min={0}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
              <Label htmlFor="cat-active" className="cursor-pointer">
                Visible
              </Label>
              <Switch
                id="cat-active"
                checked={form.isActive}
                onCheckedChange={(v) => set('isActive', v)}
              />
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading
                ? isEditing
                  ? 'Saving…'
                  : 'Creating…'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Category'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
