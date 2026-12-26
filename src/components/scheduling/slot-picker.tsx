'use client'

import { cn } from '@/lib/utils'
import type { TimeSlot } from '@/lib/scheduling/availability-engine'

interface SlotPickerProps {
  slots: TimeSlot[]
  selectedSlot: string | null
  onSelect: (time: string) => void
  primaryColor?: string
}

export function SlotPicker({
  slots,
  selectedSlot,
  onSelect,
  primaryColor = '#6366f1',
}: SlotPickerProps) {
  if (slots.length === 0) {
    return (
      <p className="text-[13px] text-slate-400 italic">
        No available slots on this day.
      </p>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {slots.map((slot) => {
        const isSelected = selectedSlot === slot.start
        const isDisabled = !slot.available

        return (
          <button
            key={slot.start}
            type="button"
            disabled={isDisabled}
            onClick={() => !isDisabled && onSelect(slot.start)}
            className={cn(
              'px-3 py-1.5 rounded-full text-[13px] font-medium border transition-all',
              isDisabled &&
                'opacity-40 cursor-not-allowed bg-slate-50 border-slate-200 text-slate-400',
              !isDisabled &&
                !isSelected &&
                'border-slate-300 text-slate-700 bg-white hover:border-indigo-400 hover:text-indigo-700',
              isSelected &&
                'text-white border-transparent shadow-sm',
            )}
            style={
              isSelected
                ? { backgroundColor: primaryColor, borderColor: primaryColor }
                : undefined
            }
            aria-pressed={isSelected}
            aria-label={`${slot.start}${isDisabled ? ' (unavailable)' : ''}`}
          >
            {slot.start}
          </button>
        )
      })}
    </div>
  )
}
