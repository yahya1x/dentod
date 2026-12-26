'use client'

import { cn } from '@/lib/utils'
import type { AppointmentRow } from '@/app/(tenant)/appointments/actions'

const STATUS_CONFIG: Record<string, { bg: string; border: string; text: string; accent: string }> = {
  scheduled: {
    bg: 'bg-amber-50/80',
    border: 'border-amber-200/60',
    text: 'text-amber-900',
    accent: 'bg-amber-400',
  },
  confirmed: {
    bg: 'bg-sky-50/80',
    border: 'border-sky-200/60',
    text: 'text-sky-900',
    accent: 'bg-sky-500',
  },
  completed: {
    bg: 'bg-emerald-50/80',
    border: 'border-emerald-200/60',
    text: 'text-emerald-900',
    accent: 'bg-emerald-500',
  },
  cancelled: {
    bg: 'bg-slate-50/80',
    border: 'border-slate-200/60',
    text: 'text-slate-400',
    accent: 'bg-slate-300',
  },
}

interface AppointmentCardProps {
  appointment: AppointmentRow
  onClick: () => void
  topPx: number
  heightPx: number
}

export function AppointmentCard({
  appointment,
  onClick,
  topPx,
  heightPx,
}: AppointmentCardProps) {
  const config = STATUS_CONFIG[appointment.status] ?? STATUS_CONFIG.scheduled
  const isCancelled = appointment.status === 'cancelled'

  const startTime = new Date(appointment.starts_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  const endTime = new Date(appointment.ends_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

  const clampedHeight = Math.max(heightPx, 26)

  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick() }}
      className={cn(
        'absolute left-2 right-2 rounded-lg border overflow-hidden cursor-pointer',
        'transition-all duration-150 hover:shadow-md hover:scale-[1.01] hover:z-10',
        'focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-sky-400',
        'flex',
        config.bg,
        config.border,
        isCancelled && 'opacity-50',
      )}
      style={{ top: topPx, height: clampedHeight }}
      aria-label={`Appointment: ${appointment.patient_name}`}
    >
      {/* Left accent bar */}
      <div className={cn('w-[3px] flex-shrink-0 rounded-l-lg', config.accent)} />

      {/* Content */}
      <div className="flex-1 min-w-0 px-2.5 py-1.5 flex flex-col justify-center">
        <p className={cn(
          'text-[12px] font-semibold leading-tight truncate',
          config.text,
          isCancelled && 'line-through',
        )}>
          {appointment.patient_name}
        </p>
        {clampedHeight >= 40 && (
          <p className={cn('text-[11px] leading-tight truncate mt-0.5', config.text, 'opacity-70')}>
            {appointment.service_name ?? 'General'}
          </p>
        )}
        {clampedHeight >= 56 && (
          <p className={cn('text-[10px] leading-tight mt-0.5 tabular-nums', config.text, 'opacity-50')}>
            {startTime} – {endTime}
          </p>
        )}
      </div>
    </button>
  )
}
