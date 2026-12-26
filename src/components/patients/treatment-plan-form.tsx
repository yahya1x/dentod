'use client'

import { useState, useTransition, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import {
  createTreatmentPlan,
  updateTreatmentPlan,
} from '@/app/(tenant)/patients/[id]/treatment-actions'
import type { TreatmentPlanRow } from '@/app/(tenant)/patients/[id]/treatment-actions'

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

interface TreatmentPlanFormProps {
  patientId: string
  plan?: TreatmentPlanRow | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: () => void
}

export function TreatmentPlanForm({
  patientId,
  plan,
  open,
  onOpenChange,
  onSave,
}: TreatmentPlanFormProps) {
  const [pending, startTransition] = useTransition()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState('draft')
  const [sessionsCount, setSessionsCount] = useState(1)
  const [error, setError] = useState<string | null>(null)

  const isEdit = !!plan

  useEffect(() => {
    if (plan) {
      setTitle(plan.title)
      setDescription(plan.description ?? '')
      setStatus(plan.status)
    } else {
      setTitle('')
      setDescription('')
      setStatus('draft')
      setSessionsCount(1)
    }
    setError(null)
  }, [plan, open])

  function handleOpenChange(val: boolean) {
    if (!val) {
      setError(null)
    }
    onOpenChange(val)
  }

  function handleSave() {
    if (!title.trim()) {
      setError('Title is required.')
      return
    }
    setError(null)

    startTransition(async () => {
      try {
        if (isEdit && plan) {
          await updateTreatmentPlan(plan.id, title.trim(), description || null, status)
        } else {
          await createTreatmentPlan(patientId, title.trim(), description || null, status, sessionsCount)
        }
        onOpenChange(false)
        onSave()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save.')
      }
    })
  }

  const statusLabel = STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Treatment Plan' : 'New Treatment Plan'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="tp-title" className="text-[13px] font-semibold">
              Title <span className="text-red-400">*</span>
            </Label>
            <Input
              id="tp-title"
              placeholder="e.g. Orthodontic treatment, Root canal therapy..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="tp-desc" className="text-[13px] font-semibold">
              Description
            </Label>
            <Textarea
              id="tp-desc"
              placeholder="Treatment details, goals, notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <Label className="text-[13px] font-semibold">Status</Label>
            <Select value={status} onValueChange={(v) => v && setStatus(v)}>
              <SelectTrigger className="w-full">
                <span>{statusLabel}</span>
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Sessions count — only on create */}
          {!isEdit && (
            <div className="space-y-1.5">
              <Label htmlFor="tp-sessions" className="text-[13px] font-semibold">
                Number of Sessions
              </Label>
              <Input
                id="tp-sessions"
                type="number"
                min={1}
                max={20}
                value={sessionsCount}
                onChange={(e) => setSessionsCount(Math.max(1, Math.min(20, parseInt(e.target.value) || 1)))}
              />
            </div>
          )}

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
            <Button size="sm" onClick={handleSave} disabled={pending || !title.trim()}>
              {pending ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Saving...
                </span>
              ) : isEdit ? (
                'Save Changes'
              ) : (
                'Create Plan'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
