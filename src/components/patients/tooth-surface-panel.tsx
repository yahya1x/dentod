'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { saveToothConditions } from '@/app/(tenant)/patients/[id]/dental-chart-actions'
import type { ToothConditionRow } from '@/app/(tenant)/patients/[id]/dental-chart-actions'
import { TOOTH_NAMES } from './dental-chart'

type Surface = 'B' | 'L' | 'M' | 'D' | 'O'
type Condition =
  | 'none'
  | 'healthy'
  | 'caries'
  | 'filling'
  | 'crown'
  | 'root_canal'
  | 'fracture'
  | 'implant'
  | 'veneer'
  | 'missing'

const SURFACES: Surface[] = ['B', 'L', 'M', 'D', 'O']

const CONDITIONS: { value: Condition; label: string }[] = [
  { value: 'none',       label: 'None' },
  { value: 'healthy',    label: 'Healthy' },
  { value: 'caries',     label: 'Caries' },
  { value: 'filling',    label: 'Filling' },
  { value: 'crown',      label: 'Crown' },
  { value: 'root_canal', label: 'Root Canal' },
  { value: 'fracture',   label: 'Fracture' },
  { value: 'implant',    label: 'Implant' },
  { value: 'veneer',     label: 'Veneer' },
  { value: 'missing',    label: 'Missing' },
]

const CONDITION_COLORS: Record<Condition, { bg: string; text: string; border: string }> = {
  none:       { bg: 'bg-slate-100',   text: 'text-slate-500',  border: 'border-slate-300' },
  healthy:    { bg: 'bg-emerald-400', text: 'text-white',      border: 'border-emerald-500' },
  caries:     { bg: 'bg-amber-400',   text: 'text-white',      border: 'border-amber-500' },
  filling:    { bg: 'bg-blue-400',    text: 'text-white',      border: 'border-blue-500' },
  crown:      { bg: 'bg-purple-400',  text: 'text-white',      border: 'border-purple-500' },
  root_canal: { bg: 'bg-indigo-400',  text: 'text-white',      border: 'border-indigo-500' },
  fracture:   { bg: 'bg-orange-400',  text: 'text-white',      border: 'border-orange-500' },
  implant:    { bg: 'bg-cyan-400',    text: 'text-white',      border: 'border-cyan-500' },
  veneer:     { bg: 'bg-teal-400',    text: 'text-white',      border: 'border-teal-500' },
  missing:    { bg: 'bg-red-400',     text: 'text-white',      border: 'border-red-500' },
}

const SURFACE_LABELS: Record<Surface, string> = {
  B: 'Buccal',
  L: 'Lingual',
  M: 'Mesial',
  D: 'Distal',
  O: 'Occlusal',
}

interface ToothSurfacePanelProps {
  chartId: string
  toothNumber: number
  existingConditions: ToothConditionRow[]
  onSaved: () => void
  onClose: () => void
}

function initSurfaces(conditions: ToothConditionRow[]): Record<Surface, Condition> {
  const map: Record<Surface, Condition> = { B: 'none', L: 'none', M: 'none', D: 'none', O: 'none' }
  for (const c of conditions) {
    const s = c.surface as Surface
    if (SURFACES.includes(s)) {
      map[s] = c.condition as Condition
    }
  }
  return map
}

function initNotes(conditions: ToothConditionRow[]): string {
  return conditions.find((c) => c.notes)?.notes ?? ''
}

export function ToothSurfacePanel({
  chartId,
  toothNumber,
  existingConditions,
  onSaved,
  onClose,
}: ToothSurfacePanelProps) {
  const toothConditions = existingConditions.filter((c) => c.tooth_number === toothNumber)
  const [surfaces, setSurfaces] = useState<Record<Surface, Condition>>(() =>
    initSurfaces(toothConditions)
  )
  const [notes, setNotes] = useState(() => initNotes(toothConditions))
  const [activeSurface, setActiveSurface] = useState<Surface | null>(null)
  const [isPending, startTransition] = useTransition()

  const toothName = TOOTH_NAMES[toothNumber] ?? `Tooth ${toothNumber}`

  function handleSurfaceClick(s: Surface) {
    setActiveSurface((prev) => (prev === s ? null : s))
  }

  function handleConditionSelect(s: Surface, cond: Condition) {
    setSurfaces((prev) => ({ ...prev, [s]: cond }))
    setActiveSurface(null)
  }

  function handleSave() {
    startTransition(async () => {
      try {
        const surfaceArr = SURFACES.map((s) => ({ surface: s, condition: surfaces[s] }))
        await saveToothConditions(chartId, toothNumber, surfaceArr, notes || null)
        toast.success(`Tooth ${toothNumber} saved`)
        onSaved()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save')
      }
    })
  }

  function SurfaceBox({ surface }: { surface: Surface }) {
    const cond = surfaces[surface]
    const col = CONDITION_COLORS[cond]
    const isActive = activeSurface === surface

    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => handleSurfaceClick(surface)}
          title={SURFACE_LABELS[surface]}
          className={[
            'w-12 h-12 rounded-lg border-2 flex flex-col items-center justify-center transition-all duration-100 font-bold text-[11px]',
            col.bg,
            col.text,
            col.border,
            isActive ? 'ring-2 ring-offset-1 ring-slate-700 scale-105 z-20 relative' : 'hover:scale-105',
          ].join(' ')}
        >
          {surface}
        </button>

        {/* Condition picker dropdown */}
        {isActive && (
          <div
            className="absolute z-30 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 min-w-[140px]"
            style={{
              top: surface === 'B' ? '54px' : surface === 'L' ? '-260px' : '54px',
              left: surface === 'D' ? '-90px' : '-10px',
            }}
          >
            {CONDITIONS.map((c) => {
              const cc = CONDITION_COLORS[c.value]
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => handleConditionSelect(surface, c.value)}
                  className={[
                    'flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-[12px] hover:bg-slate-50 transition-colors',
                    surfaces[surface] === c.value ? 'bg-slate-100 font-semibold' : '',
                  ].join(' ')}
                >
                  <span
                    className={`w-3 h-3 rounded-full border ${cc.bg} ${cc.border} shrink-0`}
                  />
                  {c.label}
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Tooth {toothNumber}
          </p>
          <h3 className="text-[15px] font-bold text-slate-900 mt-0.5">{toothName}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Surface diagram — cross/plus layout */}
      <div className="flex items-center justify-center mb-6">
        <div className="grid grid-cols-3 gap-1.5 w-fit">
          {/* Row 1: empty, B, empty */}
          <div className="w-12 h-12" />
          <SurfaceBox surface="B" />
          <div className="w-12 h-12" />

          {/* Row 2: M, O, D */}
          <SurfaceBox surface="M" />
          <SurfaceBox surface="O" />
          <SurfaceBox surface="D" />

          {/* Row 3: empty, L, empty */}
          <div className="w-12 h-12" />
          <SurfaceBox surface="L" />
          <div className="w-12 h-12" />
        </div>
      </div>

      {/* Surface labels legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-5 justify-center">
        {SURFACES.map((s) => {
          const cond = surfaces[s]
          const col = CONDITION_COLORS[cond]
          return (
            <span key={s} className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <span className={`w-2.5 h-2.5 rounded-sm border ${col.bg} ${col.border}`} />
              <span className="font-semibold">{s}</span>
              <span>{SURFACE_LABELS[s]}</span>
              {cond !== 'none' && (
                <span className="text-slate-400">
                  — {CONDITIONS.find((c) => c.value === cond)?.label}
                </span>
              )}
            </span>
          )
        })}
      </div>

      {/* Notes */}
      <div className="mb-4">
        <label className="block text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-1.5">
          Notes
        </label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Clinical notes for this tooth..."
          className="text-[13px] resize-none"
          rows={3}
        />
      </div>

      {/* Save button */}
      <Button
        onClick={handleSave}
        disabled={isPending}
        className="w-full"
        size="sm"
      >
        {isPending ? (
          <>
            <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
            Saving...
          </>
        ) : (
          'Save Conditions'
        )}
      </Button>
    </div>
  )
}
