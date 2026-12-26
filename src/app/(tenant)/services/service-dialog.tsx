'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ColorPicker } from '@/components/color-picker'
import type { ServiceRow } from './actions'

interface ServiceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  service?: ServiceRow
  onSave: (formData: FormData) => Promise<void>
}

const DEFAULT_COLOR = '#6366f1'

export function ServiceDialog({ open, onOpenChange, service, onSave }: ServiceDialogProps) {
  const isEditing = !!service

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [durationMin, setDurationMin] = useState('30')
  const [price, setPrice] = useState('0')
  const [color, setColor] = useState(DEFAULT_COLOR)
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Populate form when editing
  useEffect(() => {
    if (open) {
      if (service) {
        setName(service.name)
        setDescription(service.description ?? '')
        setDurationMin(String(service.duration_min))
        setPrice(String(service.price))
        setColor(service.color ?? DEFAULT_COLOR)
        setIsActive(service.is_active)
      } else {
        setName('')
        setDescription('')
        setDurationMin('30')
        setPrice('0')
        setColor(DEFAULT_COLOR)
        setIsActive(true)
      }
      setError(null)
    }
  }, [open, service])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Service name is required')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.set('name', name.trim())
      formData.set('description', description.trim())
      formData.set('durationMin', durationMin)
      formData.set('price', price)
      formData.set('color', color)
      formData.set('isActive', String(isActive))
      await onSave(formData)
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save service')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit service' : 'Add service'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="svc-name" className="text-sm font-medium">Name <span className="text-destructive">*</span></Label>
            <Input
              id="svc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Teeth Cleaning"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="svc-desc" className="text-sm font-medium">Description</Label>
            <Textarea
              id="svc-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              className="resize-none h-20"
            />
          </div>

          {/* Duration + Price row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="svc-duration" className="text-sm font-medium">Duration <span className="text-destructive">*</span></Label>
              <div className="flex items-center gap-1.5">
                <Input
                  id="svc-duration"
                  type="number"
                  min={5}
                  step={5}
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                  className="w-20"
                  required
                />
                <span className="text-sm text-slate-500 shrink-0">min</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc-price" className="text-sm font-medium">Price <span className="text-destructive">*</span></Label>
              <div className="flex items-center gap-1.5">
                <span className="text-sm text-slate-500 shrink-0">$</span>
                <Input
                  id="svc-price"
                  type="number"
                  min={0}
                  step={0.01}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          {/* Color + Active row */}
          <div className="flex items-end justify-between gap-4">
            <ColorPicker
              value={color}
              onChange={setColor}
              label="Color"
            />

            <div className="flex items-center gap-2 pb-1">
              <Switch
                id="svc-active"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
              <Label htmlFor="svc-active" className="text-sm font-medium cursor-pointer">Active</Label>
            </div>
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="min-w-[80px]">
              {saving ? (
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Saving…
                </span>
              ) : isEditing ? 'Update' : 'Add service'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
