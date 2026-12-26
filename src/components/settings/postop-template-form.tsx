'use client'

import { useState, useTransition, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createPostOpTemplate, updatePostOpTemplate } from '@/app/(tenant)/settings/postop-actions'
import type { PostOpTemplateRow } from '@/app/(tenant)/settings/postop-actions'

interface ServiceOption {
  id: string
  name: string
}

interface PostOpTemplateFormProps {
  template?: PostOpTemplateRow | null
  services: ServiceOption[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: () => void
}

export function PostOpTemplateForm({
  template,
  services,
  open,
  onOpenChange,
  onSave,
}: PostOpTemplateFormProps) {
  const [pending, startTransition] = useTransition()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [isDefault, setIsDefault] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Populate when editing
  useEffect(() => {
    if (open) {
      setTitle(template?.title ?? '')
      setContent(template?.content ?? '')
      setServiceId(template?.service_id ?? '')
      setIsDefault(template?.is_default ?? false)
      setError(null)
    }
  }, [open, template])

  function reset() {
    setTitle('')
    setContent('')
    setServiceId('')
    setIsDefault(false)
    setError(null)
  }

  function handleOpenChange(val: boolean) {
    if (!val) reset()
    onOpenChange(val)
  }

  function handleSave() {
    if (!title.trim()) {
      setError('Title is required.')
      return
    }
    if (!content.trim()) {
      setError('Content is required.')
      return
    }
    setError(null)

    startTransition(async () => {
      try {
        if (template) {
          await updatePostOpTemplate(template.id, title.trim(), content.trim(), serviceId || null, isDefault)
        } else {
          await createPostOpTemplate(title.trim(), content.trim(), serviceId || null, isDefault)
        }
        reset()
        onOpenChange(false)
        onSave()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save template.')
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{template ? 'Edit Template' : 'New Post-Op Template'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="postop-title" className="text-[13px] font-semibold">
              Title <span className="text-red-400">*</span>
            </Label>
            <Input
              id="postop-title"
              placeholder="e.g. Post-Extraction Care, After Whitening..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Content */}
          <div className="space-y-1.5">
            <Label htmlFor="postop-content" className="text-[13px] font-semibold">
              Instructions <span className="text-red-400">*</span>
            </Label>
            <Textarea
              id="postop-content"
              placeholder="Write post-operative instructions here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              className="resize-y text-[13px] leading-relaxed"
            />
          </div>

          {/* Service link */}
          {services.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-[13px] font-semibold">Linked Service (optional)</Label>
              <select
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
              >
                <option value="">None</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Is Default */}
          <div className="flex items-center justify-between gap-4 py-1">
            <div className="space-y-0.5">
              <Label className="text-[13px] font-semibold">Set as default</Label>
              <p className="text-[11px] text-slate-400">Pre-selected when issuing post-op instructions</p>
            </div>
            <Switch checked={isDefault} onCheckedChange={setIsDefault} />
          </div>

          {error && (
            <p className="text-[13px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={pending}>
              {pending ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Saving...
                </span>
              ) : (
                template ? 'Save Changes' : 'Create Template'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
