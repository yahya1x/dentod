'use client'

import { AppointmentCard } from './appointment-card'
import type { AppointmentRow, DoctorRow } from '@/app/(tenant)/appointments/actions'

const START_HOUR = 8
const END_HOUR = 20
const HOUR_HEIGHT = 64
const TOP_PADDING = 16

interface WeekGridProps {
  appointments: AppointmentRow[]
  doctors: DoctorRow[]
  weekStart: string
  onAppointmentClick: (id: string) => void
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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

export function WeekGrid({
  appointments,
  doctors,
  weekStart,
  onAppointmentClick,
}: WeekGridProps) {
  const totalHours = END_HOUR - START_HOUR
  const totalHeight = totalHours * HOUR_HEIGHT + TOP_PADDING * 2
  const hours = Array.from({ length: totalHours + 1 }, (_, i) => START_HOUR + i)

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart + 'T00:00:00')
    d.setDate(d.getDate() + i)
    return d.toISOString().slice(0, 10)
  })

  const useDoctors = doctors.length > 0

  function renderHourLines() {
    return hours.slice(0, -1).map((h, i) => (
      <div key={h} className="absolute left-0 right-0" style={{ top: (h - START_HOUR) * HOUR_HEIGHT + TOP_PADDING, height: HOUR_HEIGHT }}>
        <div className="absolute top-0 left-0 right-0 border-t border-slate-200/70" />
        {i % 2 === 1 && <div className="absolute inset-0 bg-slate-50/40 pointer-events-none" />}
        <div className="absolute left-2 right-0 border-t border-dashed border-slate-100" style={{ top: HOUR_HEIGHT / 2 }} />
      </div>
    ))
  }

  function renderAppointments(appts: AppointmentRow[]) {
    return appts.map((appt) => {
      const startMins = timeToMinutes(new Date(appt.starts_at).toTimeString().slice(0, 5))
      const endMins = timeToMinutes(new Date(appt.ends_at).toTimeString().slice(0, 5))
      if (startMins < START_HOUR * 60 || startMins >= END_HOUR * 60) return null
      return (
        <AppointmentCard
          key={appt.id}
          appointment={appt}
          topPx={minutesToPx(startMins)}
          heightPx={((endMins - startMins) / 60) * HOUR_HEIGHT}
          onClick={() => onAppointmentClick(appt.id)}
        />
      )
    })
  }

  return (
    <div className="overflow-auto" style={{ maxHeight: 'calc(100vh - 220px)' }}>
      <div className="flex min-w-max">
        {/* Hour labels column */}
        <div className="flex-shrink-0 w-[72px]">
          <div className="h-11 border-b border-slate-200" />
          <div style={{ height: totalHeight, position: 'relative' }}>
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
        </div>

        {/* Day columns */}
        {days.map((day) => {
          const dayAppts = appointments.filter((a) => a.starts_at.startsWith(day))
          const dateObj = new Date(day + 'T00:00:00')
          const dayNum = dateObj.getDate()
          const dayLabel = DAY_LABELS[dateObj.getDay()]
          const isToday = day === new Date().toISOString().slice(0, 10)

          if (useDoctors) {
            return (
              <div key={day} className="flex">
                {doctors.map((doctor) => {
                  const colAppts = dayAppts.filter((a) => a.doctor_id === doctor.id)
                  return (
                    <div key={doctor.id} className="w-36 flex-shrink-0 border-l border-slate-200">
                      <div className={`h-11 border-b border-slate-200 flex flex-col items-center justify-center px-1 ${isToday ? 'bg-sky-50/60' : ''}`}>
                        <div className="flex items-center gap-1">
                          <span className={`text-[11px] font-medium ${isToday ? 'text-sky-600' : 'text-slate-500'}`}>
                            {dayLabel}
                          </span>
                          <span className={`text-[13px] font-bold ${isToday ? 'bg-sky-600 text-white w-6 h-6 rounded-full flex items-center justify-center' : 'text-slate-800'}`}>
                            {dayNum}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 truncate w-full text-center">
                          {doctor.name}
                        </span>
                      </div>
                      <div className="relative" style={{ height: totalHeight }}>
                        {renderHourLines()}
                        {renderAppointments(colAppts)}
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          }

          return (
            <div key={day} className="w-40 flex-shrink-0 border-l border-slate-200">
              <div className={`h-11 border-b border-slate-200 flex items-center justify-center gap-1.5 ${isToday ? 'bg-sky-50/60' : ''}`}>
                <span className={`text-[11px] font-medium ${isToday ? 'text-sky-600' : 'text-slate-500'}`}>
                  {dayLabel}
                </span>
                <span className={`text-[13px] font-bold ${isToday ? 'bg-sky-600 text-white w-6 h-6 rounded-full flex items-center justify-center' : 'text-slate-800'}`}>
                  {dayNum}
                </span>
              </div>
              <div className="relative" style={{ height: totalHeight }}>
                {renderHourLines()}
                {renderAppointments(dayAppts)}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
