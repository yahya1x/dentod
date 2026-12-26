'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createPostOpInstruction } from '@/app/(tenant)/patients/[id]/postop-actions'
import type { PostOpTemplateLite } from '@/app/(tenant)/patients/[id]/postop-actions'
import type { AppointmentDetailRow } from '@/app/(tenant)/patients/[id]/actions'

interface PostOpFormProps {
  patientId: string
  templates: PostOpTemplateLite[]
  appointments: AppointmentDetailRow[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: () => void
}

function formatApptLabel(appt: AppointmentDetailRow): string {
  const d = new Date(appt.starts_at)
  const date = d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const svc = appt.service_name ? ` — ${appt.service_name}` : ''
  return `${date} ${time}${svc}`
}

export function PostOpForm({
  patientId,
  templates,
  appointments,
  open,
  onOpenChange,
  onSave,
}: PostOpFormProps) {
  const [pending, startTransition] = useTransition()
  const [templateId, setTemplateId] = useState('')
  const [content, setContent] = useState('')
  const [appointmentId, setAppointmentId] = useState('')
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setTemplateId('')
    setContent('')
    setAppointmentId('')
    setError(null)
  }

  function handleOpenChange(val: boolean) {
    if (!val) reset()
    onOpenChange(val)
  }

  function handleTemplateChange(id: string) {
    setTemplateId(id)
    if (id) {
      const tpl = templates.find((t) => t.id === id)
      if (tpl) setContent(tpl.content)
    } else {
      setContent('')
    }
  }

  function handleSave() {
    if (!content.trim()) {
      setError('Instructions content is required.')
      return
    }
    setError(null)

    startTransition(async () => {
      try {
        await createPostOpInstruction(
          patientId,
          appointmentId || null,
          templateId || null,
          content.trim()
        )
        reset()
        onOpenChange(false)
        onSave()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save.')
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Issue Post-Op Instructions</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Template select */}
          {templates.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-[13px] font-semibold">Template (optional)</Label>
              <select
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                value={templateId}
                onChange={(e) => handleTemplateChange(e.target.value)}
              >
                <option value="">Custom (no template)</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}{t.is_default ? ' ★' : ''}
                  </option>
                ))}
              </select>
              {templateId && (
                <p className="text-[11px] text-slate-400">Content pre-filled from template — you can edit it below.</p>
              )}
            </div>
          )}

          {/* Content */}
          <div className="space-y-1.5">
            <Label htmlFor="postop-content" className="text-[13px] font-semibold">
              Instructions <span className="text-red-400">*</span>
            </Label>
            <Textarea
              id="postop-content"
              placeholder="Enter post-operative care instructions..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              className="resize-y text-[13px] leading-relaxed"
            />
          </div>

          {/* Appointment (optional) */}
          {appointments.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-[13px] font-semibold">Linked Appointment (optional)</Label>
              <select
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
              >
                <option value="">None</option>
                {appointments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {formatApptLabel(a)}
                  </option>
                ))}
              </select>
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
            <Button size="sm" onClick={handleSave} disabled={pending}>
              {pending ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Saving...
                </span>
              ) : (
                'Issue Instructions'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
