'use client'

import { useEffect, useRef, useState } from 'react'
import { AppointmentCard } from './appointment-card'
import type { AppointmentRow } from '@/app/(tenant)/appointments/actions'

const START_HOUR = 8
const END_HOUR = 20
const HOUR_HEIGHT = 64
const TOP_PADDING = 16

interface DayTimelineProps {
  appointments: AppointmentRow[]
  date: string
  onSlotClick: (time: string) => void
  onAppointmentClick: (id: string) => void
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function minutesToPx(minutes: number): number {
  return ((minutes - START_HOUR * 60) / 60) * HOUR_HEIGHT + TOP_PADDING
}

function formatHour(h: number): string {
  if (h === 0 || h === 12) return `12 ${h < 12 ? 'AM' : 'PM'}`
  return `${h > 12 ? h - 12 : h} ${h < 12 ? 'AM' : 'PM'}`
}

export function DayTimeline({
  appointments,
  date,
  onSlotClick,
  onAppointmentClick,
}: DayTimelineProps) {
  const totalHours = END_HOUR - START_HOUR
  const totalHeight = totalHours * HOUR_HEIGHT + TOP_PADDING * 2

  const [currentMinutes, setCurrentMinutes] = useState<number | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)
    if (date !== today) {
      setCurrentMinutes(null)
      return
    }

    function update() {
      const now = new Date()
      const mins = now.getHours() * 60 + now.getMinutes()
      setCurrentMinutes(mins)
    }

    update()
    const interval = setInterval(update, 60_000)
    return () => clearInterval(interval)
  }, [date])

  // Auto-scroll to current time or 9 AM on mount
  useEffect(() => {
    if (!containerRef.current) return
    const scrollTarget = currentMinutes
      ? minutesToPx(currentMinutes) - 120
      : minutesToPx(9 * 60) - 40
    containerRef.current.scrollTop = Math.max(0, scrollTarget)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function handleGridClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!gridRef.current) return
    const rect = gridRef.current.getBoundingClientRect()
    const y = e.clientY - rect.top
    const minutes = Math.floor(((y - TOP_PADDING) / HOUR_HEIGHT) * 60) + START_HOUR * 60
    const snapped = Math.floor(minutes / 15) * 15
    const h = Math.floor(snapped / 60)
    const m = snapped % 60
    if (h < START_HOUR || h >= END_HOUR) return
    const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    onSlotClick(time)
  }

  const hours = Array.from({ length: totalHours + 1 }, (_, i) => START_HOUR + i)

  return (
    <div
      ref={containerRef}
      className="overflow-auto"
      style={{ maxHeight: 'calc(100vh - 220px)' }}
    >
      <div className="flex" style={{ minHeight: totalHeight }}>
        {/* Hour labels */}
        <div className="flex-shrink-0 w-[72px] select-none relative" style={{ height: totalHeight }}>
          {hours.map((h) => (
            <div
              key={h}
              className="absolute right-0 pr-3 flex items-center"
              style={{ top: (h - START_HOUR) * HOUR_HEIGHT + TOP_PADDING - 8 }}
            >
              <span className="text-[11px] font-medium text-slate-400 tabular-nums tracking-tight">
                {formatHour(h)}
              </span>
            </div>
          ))}
        </div>

        {/* Timeline grid */}
        <div
          ref={gridRef}
          className="flex-1 relative cursor-crosshair"
          style={{ height: totalHeight }}
          onClick={handleGridClick}
        >
          {/* Hour rows with alternating bands */}
          {hours.slice(0, -1).map((h, i) => (
            <div
              key={h}
              className="absolute left-0 right-0"
              style={{
                top: (h - START_HOUR) * HOUR_HEIGHT + TOP_PADDING,
                height: HOUR_HEIGHT,
              }}
            >
              {/* Hour line */}
              <div className="absolute top-0 left-0 right-0 border-t border-slate-200/70" />
              {/* Alternating subtle band */}
              {i % 2 === 1 && (
                <div className="absolute inset-0 bg-slate-50/40 pointer-events-none" />
              )}
              {/* Half-hour line */}
              <div
                className="absolute left-4 right-0 border-t border-dashed border-slate-100"
                style={{ top: HOUR_HEIGHT / 2 }}
              />
            </div>
          ))}

          {/* Bottom border for last hour */}
          <div
            className="absolute left-0 right-0 border-t border-slate-200/70"
            style={{ top: totalHours * HOUR_HEIGHT + TOP_PADDING }}
          />

          {/* Current time indicator */}
          {currentMinutes !== null &&
            currentMinutes >= START_HOUR * 60 &&
            currentMinutes <= END_HOUR * 60 && (
              <div
                className="absolute left-0 right-0 z-20 pointer-events-none"
                style={{ top: minutesToPx(currentMinutes) }}
              >
                <div className="relative flex items-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm shadow-rose-200 -ml-[5px]" />
                  <div className="flex-1 h-[2px] bg-gradient-to-r from-rose-500 to-rose-400/60" />
                </div>
              </div>
            )}

          {/* Appointment cards */}
          {appointments.map((appt) => {
            const startMins = timeToMinutes(
              new Date(appt.starts_at).toTimeString().slice(0, 5),
            )
            const endMins = timeToMinutes(
              new Date(appt.ends_at).toTimeString().slice(0, 5),
            )
            const topPx = minutesToPx(startMins)
            const heightPx = ((endMins - startMins) / 60) * HOUR_HEIGHT

            if (startMins < START_HOUR * 60 || startMins >= END_HOUR * 60) return null

            return (
              <AppointmentCard
                key={appt.id}
                appointment={appt}
                topPx={topPx}
                heightPx={heightPx}
                onClick={() => onAppointmentClick(appt.id)}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
