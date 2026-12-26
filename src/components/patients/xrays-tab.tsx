'use client'

import { useState, useTransition, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Upload, X, ZoomIn, Trash2, ImageOff, ChevronLeft, ChevronRight, ScanLine } from 'lucide-react'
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
import { EmptyState } from '@/components/empty-state'
import { deleteXray } from '@/app/(tenant)/patients/[id]/xray-actions'
import type { XrayRow } from '@/app/(tenant)/patients/[id]/xray-actions'
import type { AppointmentDetailRow } from '@/app/(tenant)/patients/[id]/actions'

interface XraysTabProps {
  patientId: string
  xrays: XrayRow[]
  appointments: AppointmentDetailRow[]
}

function formatDate(ts: string) {
  return new Date(ts).toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function formatApptLabel(appt: AppointmentDetailRow): string {
  const d = new Date(appt.starts_at)
  const date = d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const svc = appt.service_name ? ` — ${appt.service_name}` : ''
  return `${date} ${time}${svc}`
}

// ─── Upload Dialog ───────────────────────────────────────────────────────────

function XrayUploadDialog({
  patientId,
  appointments,
  open,
  onOpenChange,
  onSave,
}: {
  patientId: string
  appointments: AppointmentDetailRow[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [type, setType] = useState('')
  const [notes, setNotes] = useState('')
  const [appointmentId, setAppointmentId] = useState('')
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function reset() {
    setFile(null)
    setPreview(null)
    setType('')
    setNotes('')
    setAppointmentId('')
    setError(null)
    setUploading(false)
  }

  function handleOpenChange(val: boolean) {
    if (!val) reset()
    onOpenChange(val)
  }

  function handleFileSelect(f: File) {
    if (!f.type.startsWith('image/')) {
      setError('Only image files are accepted.')
      return
    }
    setFile(f)
    setError(null)
    const reader = new FileReader()
    reader.onload = (e) => setPreview(e.target?.result as string)
    reader.readAsDataURL(f)
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) handleFileSelect(f)
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
    setDragging(true)
  }

  function handleDragLeave() {
    setDragging(false)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files?.[0]
    if (f) handleFileSelect(f)
  }

  async function handleUpload() {
    if (!file) {
      setError('Please select an image file.')
      return
    }
    setError(null)
    setUploading(true)

    try {
      const formData = new FormData()
      formData.set('file', file)
      formData.set('patientId', patientId)
      if (type) formData.set('type', type)
      if (notes) formData.set('notes', notes)
      if (appointmentId) formData.set('appointmentId', appointmentId)

      const res = await fetch('/api/upload/xray', { method: 'POST', body: formData })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? 'Upload failed')
      }

      reset()
      onOpenChange(false)
      onSave()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
      setUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upload X-Ray</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Drop zone */}
          <div
            className={`relative border-2 border-dashed rounded-xl transition-colors cursor-pointer ${
              dragging
                ? 'border-indigo-400 bg-indigo-50/50'
                : 'border-slate-200 hover:border-slate-300 bg-slate-50/40'
            }`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {preview ? (
              <div className="relative">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full h-48 object-contain rounded-xl"
                />
                <button
                  type="button"
                  className="absolute top-2 right-2 bg-white/90 rounded-full p-1 shadow hover:bg-white"
                  onClick={(e) => {
                    e.stopPropagation()
                    setFile(null)
                    setPreview(null)
                  }}
                >
                  <X className="w-3.5 h-3.5 text-slate-600" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-slate-400">
                <Upload className="w-8 h-8" strokeWidth={1.5} />
                <p className="text-[13px] font-medium text-slate-600">Drop image here or click to browse</p>
                <p className="text-[11px]">PNG, JPG, WEBP accepted</p>
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleInputChange}
          />

          {/* Type */}
          <div className="space-y-1.5">
            <Label className="text-[13px] font-semibold">Type / Reference (optional)</Label>
            <Input
              placeholder="e.g. Panoramic, Tooth 12, Periapical"
              value={type}
              onChange={(e) => setType(e.target.value)}
            />
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label className="text-[13px] font-semibold">Notes (optional)</Label>
            <Textarea
              placeholder="Observations, findings..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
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
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={handleUpload} disabled={uploading || !file}>
              {uploading ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Uploading...
                </span>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─── Lightbox ────────────────────────────────────────────────────────────────

function XrayLightbox({
  xrays,
  initialIndex,
  open,
  onOpenChange,
}: {
  xrays: XrayRow[]
  initialIndex: number
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [index, setIndex] = useState(initialIndex)

  // Sync when dialog opens with a new initial index
  const handleOpenChange = useCallback(
    (val: boolean) => {
      if (val) setIndex(initialIndex)
      onOpenChange(val)
    },
    [initialIndex, onOpenChange]
  )

  // Update index when initialIndex changes while open
  if (open && index !== initialIndex && xrays.length > 0) {
    setIndex(initialIndex)
  }

  const current = xrays[index]
  if (!current) return null

  function prev() {
    setIndex((i) => (i - 1 + xrays.length) % xrays.length)
  }

  function next() {
    setIndex((i) => (i + 1) % xrays.length)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[92vh] overflow-hidden flex flex-col p-0">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
          <p className="text-[14px] font-semibold text-slate-900">
            {current.type ?? 'X-Ray'}
            <span className="text-slate-400 font-normal ml-2 text-[12px]">
              {formatDate(current.taken_at)}
            </span>
          </p>
          {xrays.length > 1 && (
            <span className="text-[12px] text-slate-400">
              {index + 1} / {xrays.length}
            </span>
          )}
        </div>

        {/* Image */}
        <div className="relative flex-1 min-h-0 flex items-center justify-center bg-slate-950 px-2 py-4">
          <img
            src={current.url}
            alt={current.type ?? 'X-Ray'}
            className="max-h-[60vh] max-w-full object-contain rounded-lg"
          />
          {xrays.length > 1 && (
            <>
              <button
                onClick={prev}
                className="absolute left-3 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={next}
                className="absolute right-3 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Notes */}
        {current.notes && (
          <div className="px-5 py-3 border-t border-slate-100 bg-white">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1">Notes</p>
            <p className="text-[13px] text-slate-700 whitespace-pre-wrap">{current.notes}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Tab ────────────────────────────────────────────────────────────────

export function XraysTab({ patientId, xrays, appointments }: XraysTabProps) {
  const router = useRouter()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const [, startTransition] = useTransition()

  function handleRefresh() {
    router.refresh()
  }

  function openLightbox(index: number) {
    setLightboxIndex(index)
    setLightboxOpen(true)
  }

  function handleDelete(xrayId: string) {
    if (!confirm('Delete this x-ray? This cannot be undone.')) return
    startTransition(async () => {
      await deleteXray(xrayId)
      handleRefresh()
    })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-[13px] text-slate-500">
          {xrays.length} x-ray{xrays.length !== 1 ? 's' : ''}
        </p>
        <Button size="sm" onClick={() => setUploadOpen(true)}>
          <Upload className="w-3.5 h-3.5" />
          Upload X-Ray
        </Button>
      </div>

      {xrays.length === 0 ? (
        <EmptyState
          icon={ScanLine}
          title="No x-rays yet"
          description="Upload x-ray images for this patient to keep them organised here."
          action={
            <Button size="sm" onClick={() => setUploadOpen(true)}>
              <Upload className="w-3.5 h-3.5" />
              Upload X-Ray
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {xrays.map((xray, i) => (
            <div
              key={xray.id}
              className="group relative bg-white rounded-2xl border border-slate-200/60 overflow-hidden"
              style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
            >
              {/* Thumbnail */}
              <div
                className="relative aspect-square bg-slate-100 cursor-pointer overflow-hidden"
                onClick={() => openLightbox(i)}
              >
                <img
                  src={xray.url}
                  alt={xray.type ?? 'X-Ray'}
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                  onError={(e) => {
                    const el = e.currentTarget
                    el.style.display = 'none'
                    el.parentElement?.classList.add('flex', 'items-center', 'justify-center')
                  }}
                />
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/30 transition-colors flex items-center justify-center">
                  <ZoomIn className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>

              {/* Info */}
              <div className="px-3 py-2.5">
                <p className="text-[12px] font-semibold text-slate-800 truncate">
                  {xray.type ?? 'X-Ray'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(xray.taken_at)}</p>
                {xray.notes && (
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {xray.notes}
                  </p>
                )}
              </div>

              {/* Delete button */}
              <button
                className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 shadow opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 hover:text-red-500 text-slate-500"
                onClick={() => handleDelete(xray.id)}
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <XrayUploadDialog
        patientId={patientId}
        appointments={appointments}
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onSave={handleRefresh}
      />

      {xrays.length > 0 && (
        <XrayLightbox
          xrays={xrays}
          initialIndex={lightboxIndex}
          open={lightboxOpen}
          onOpenChange={setLightboxOpen}
        />
      )}
    </div>
  )
}
