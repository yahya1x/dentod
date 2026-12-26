'use client'

import type { ToothConditionRow } from '@/app/(tenant)/patients/[id]/dental-chart-actions'

// FDI quadrant layout:
// Upper Right (Q1): 18 17 16 15 14 13 12 11
// Upper Left  (Q2): 21 22 23 24 25 26 27 28
// Lower Left  (Q3): 38 37 36 35 34 33 32 31  (note: plan says 38-31 left→right in layout display)
// Lower Right (Q4): 48 47 46 45 44 43 42 41

const UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11]
const UPPER_LEFT  = [21, 22, 23, 24, 25, 26, 27, 28]
const LOWER_LEFT  = [38, 37, 36, 35, 34, 33, 32, 31]
const LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41]

export const TOOTH_NAMES: Record<number, string> = {
  // Upper Right (Q1)
  18: 'Upper Right Third Molar',
  17: 'Upper Right Second Molar',
  16: 'Upper Right First Molar',
  15: 'Upper Right Second Premolar',
  14: 'Upper Right First Premolar',
  13: 'Upper Right Canine',
  12: 'Upper Right Lateral Incisor',
  11: 'Upper Right Central Incisor',
  // Upper Left (Q2)
  21: 'Upper Left Central Incisor',
  22: 'Upper Left Lateral Incisor',
  23: 'Upper Left Canine',
  24: 'Upper Left First Premolar',
  25: 'Upper Left Second Premolar',
  26: 'Upper Left First Molar',
  27: 'Upper Left Second Molar',
  28: 'Upper Left Third Molar',
  // Lower Left (Q3)
  31: 'Lower Left Central Incisor',
  32: 'Lower Left Lateral Incisor',
  33: 'Lower Left Canine',
  34: 'Lower Left First Premolar',
  35: 'Lower Left Second Premolar',
  36: 'Lower Left First Molar',
  37: 'Lower Left Second Molar',
  38: 'Lower Left Third Molar',
  // Lower Right (Q4)
  41: 'Lower Right Central Incisor',
  42: 'Lower Right Lateral Incisor',
  43: 'Lower Right Canine',
  44: 'Lower Right First Premolar',
  45: 'Lower Right Second Premolar',
  46: 'Lower Right First Molar',
  47: 'Lower Right Second Molar',
  48: 'Lower Right Third Molar',
}

// Priority: missing > caries/fracture > filling/crown/etc > healthy > none
function getToothColor(conditions: ToothConditionRow[]): {
  bg: string
  border: string
  text: string
  ring: string
} {
  if (conditions.length === 0) {
    return {
      bg: 'bg-slate-100',
      border: 'border-slate-300',
      text: 'text-slate-500',
      ring: 'ring-slate-400',
    }
  }

  const conds = conditions.map((c) => c.condition)

  if (conds.includes('missing')) {
    return {
      bg: 'bg-red-100',
      border: 'border-red-400',
      text: 'text-red-700',
      ring: 'ring-red-500',
    }
  }

  if (conds.includes('caries') || conds.includes('fracture')) {
    return {
      bg: 'bg-amber-100',
      border: 'border-amber-400',
      text: 'text-amber-700',
      ring: 'ring-amber-500',
    }
  }

  const restorative = ['filling', 'crown', 'root_canal', 'implant', 'veneer']
  if (conds.some((c) => restorative.includes(c))) {
    return {
      bg: 'bg-indigo-100',
      border: 'border-indigo-400',
      text: 'text-indigo-700',
      ring: 'ring-indigo-500',
    }
  }

  if (conds.includes('healthy')) {
    return {
      bg: 'bg-emerald-100',
      border: 'border-emerald-400',
      text: 'text-emerald-700',
      ring: 'ring-emerald-500',
    }
  }

  return {
    bg: 'bg-slate-100',
    border: 'border-slate-300',
    text: 'text-slate-500',
    ring: 'ring-slate-400',
  }
}

interface DentalChartProps {
  conditions: ToothConditionRow[]
  selectedTooth: number | null
  onSelectTooth: (toothNumber: number) => void
}

function ToothButton({
  fdi,
  conditions,
  selected,
  onClick,
}: {
  fdi: number
  conditions: ToothConditionRow[]
  selected: boolean
  onClick: () => void
}) {
  const color = getToothColor(conditions)

  return (
    <button
      type="button"
      onClick={onClick}
      title={TOOTH_NAMES[fdi] ?? `Tooth ${fdi}`}
      className={[
        'flex flex-col items-center justify-center w-10 h-12 rounded-lg border-2 transition-all duration-150 select-none',
        color.bg,
        color.border,
        color.text,
        selected
          ? `ring-2 ring-offset-1 ${color.ring} scale-110 shadow-md z-10 relative`
          : 'hover:scale-105 hover:shadow-sm',
      ].join(' ')}
    >
      <span className="text-[10px] font-bold leading-none">{fdi}</span>
    </button>
  )
}

function QuadrantRow({
  teeth,
  conditions,
  selectedTooth,
  onSelectTooth,
  reversed = false,
}: {
  teeth: number[]
  conditions: ToothConditionRow[]
  selectedTooth: number | null
  onSelectTooth: (fdi: number) => void
  reversed?: boolean
}) {
  const display = reversed ? [...teeth].reverse() : teeth
  return (
    <div className="flex items-end gap-1">
      {display.map((fdi) => (
        <ToothButton
          key={fdi}
          fdi={fdi}
          conditions={conditions.filter((c) => c.tooth_number === fdi)}
          selected={selectedTooth === fdi}
          onClick={() => onSelectTooth(fdi)}
        />
      ))}
    </div>
  )
}

export function DentalChart({ conditions, selectedTooth, onSelectTooth }: DentalChartProps) {
  return (
    <div className="select-none">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 mb-4 text-[11px] text-slate-500">
        <span className="font-semibold uppercase tracking-widest text-slate-400 mr-1">Legend:</span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-slate-200 border border-slate-300 inline-block" />
          Not assessed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-emerald-200 border border-emerald-400 inline-block" />
          Healthy
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-amber-200 border border-amber-400 inline-block" />
          Caries / Fracture
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-indigo-200 border border-indigo-400 inline-block" />
          Restored
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-red-200 border border-red-400 inline-block" />
          Missing
        </span>
      </div>

      {/* Chart grid */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 overflow-x-auto">
        <div className="min-w-max mx-auto w-fit space-y-1">
          {/* Upper jaw label */}
          <div className="flex items-center gap-3 mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 w-16 text-right">
              Upper
            </span>
            <div className="flex items-end gap-4">
              {/* Upper Right */}
              <div className="flex flex-col items-end gap-1">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 self-end">Right</span>
                <QuadrantRow
                  teeth={UPPER_RIGHT}
                  conditions={conditions}
                  selectedTooth={selectedTooth}
                  onSelectTooth={onSelectTooth}
                />
              </div>

              {/* Midline */}
              <div className="w-px bg-slate-300 self-stretch mx-1" />

              {/* Upper Left */}
              <div className="flex flex-col items-start gap-1">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 self-start">Left</span>
                <QuadrantRow
                  teeth={UPPER_LEFT}
                  conditions={conditions}
                  selectedTooth={selectedTooth}
                  onSelectTooth={onSelectTooth}
                />
              </div>
            </div>
          </div>

          {/* Horizontal jaw divider */}
          <div className="flex items-center gap-3 my-1">
            <span className="w-16" />
            <div className="h-px flex-1 bg-slate-300" />
          </div>

          {/* Lower jaw label */}
          <div className="flex items-center gap-3 mt-2">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 w-16 text-right">
              Lower
            </span>
            <div className="flex items-start gap-4">
              {/* Lower Right */}
              <div className="flex flex-col items-end gap-1">
                <QuadrantRow
                  teeth={LOWER_RIGHT}
                  conditions={conditions}
                  selectedTooth={selectedTooth}
                  onSelectTooth={onSelectTooth}
                />
                <span className="text-[9px] uppercase tracking-wider text-slate-400 self-end">Right</span>
              </div>

              {/* Midline */}
              <div className="w-px bg-slate-300 self-stretch mx-1" />

              {/* Lower Left */}
              <div className="flex flex-col items-start gap-1">
                <QuadrantRow
                  teeth={LOWER_LEFT}
                  conditions={conditions}
                  selectedTooth={selectedTooth}
                  onSelectTooth={onSelectTooth}
                />
                <span className="text-[9px] uppercase tracking-wider text-slate-400 self-start">Left</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-2 text-[11px] text-slate-400 text-center">
        Click any tooth to view or edit surface conditions
      </p>
    </div>
  )
}
