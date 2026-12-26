'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, CalendarDays, Plus, Clock } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DayTimeline } from '@/components/scheduling/day-timeline'
import { WeekGrid } from '@/components/scheduling/week-grid'
import { AppointmentModal } from '@/components/scheduling/appointment-modal'
import { useTenant } from '@/components/tenant/tenant-context'
import {
  getAppointments,
  updateAppointmentStatus,
  type AppointmentRow,
  type DoctorRow,
} from './actions'

interface AppointmentsClientProps {
  initialAppointments: AppointmentRow[]
  doctors: DoctorRow[]
  initialDate: string
}

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function getWeekStart(dateStr: string): string {
  const d = parseLocalDate(dateStr)
  d.setDate(d.getDate() - d.getDay())
  return toLocalDateStr(d)
}

function addDays(dateStr: string, n: number): string {
  const d = parseLocalDate(dateStr)
  d.setDate(d.getDate() + n)
  return toLocalDateStr(d)
}

function formatDateLabel(dateStr: string): string {
  const d = parseLocalDate(dateStr)
  const weekday = d.toLocaleDateString([], { weekday: 'long' })
  const day = d.getDate()
  const month = d.toLocaleDateString([], { month: 'long' })
  return `${weekday}, ${day} ${month}`
}

function formatWeekLabel(weekStart: string): string {
  const start = parseLocalDate(weekStart)
  const end = parseLocalDate(weekStart)
  end.setDate(end.getDate() + 6)
  return `${start.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`
}

export function AppointmentsClient({
  initialAppointments,
  doctors,
  initialDate,
}: AppointmentsClientProps) {
  const { isMultiDoctor, user } = useTenant()
  const router = useRouter()

  const [view, setView] = useState<'day' | 'week'>('day')
  const [currentDate, setCurrentDate] = useState(initialDate)
  const [doctorFilter, setDoctorFilter] = useState<string>('all')
  const [appointments, setAppointments] =
    useState<AppointmentRow[]>(initialAppointments)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [, startTransition] = useTransition()

  const weekStart = getWeekStart(currentDate)
  const isToday = currentDate === toLocalDateStr(new Date())

  async function loadAppointments(date: string, wkStart: string) {
    const start = view === 'week' ? wkStart : date
    const end = view === 'week' ? addDays(wkStart, 7) : addDays(date, 1)
    const filter = doctorFilter !== 'all' ? doctorFilter : undefined
    const rows = await getAppointments(start, end, filter)
    setAppointments(rows)
  }

  function navigate(direction: 'prev' | 'next') {
    startTransition(async () => {
      const delta = view === 'week' ? 7 : 1
      const newDate =
        direction === 'next'
          ? addDays(currentDate, delta)
          : addDays(currentDate, -delta)
      setCurrentDate(newDate)
      await loadAppointments(newDate, getWeekStart(newDate))
    })
  }

  function goToday() {
    startTransition(async () => {
      const today = toLocalDateStr(new Date())
      setCurrentDate(today)
      await loadAppointments(today, getWeekStart(today))
    })
  }

  async function handleDoctorFilter(val: string | null) {
    if (val === null) return
    setDoctorFilter(val)
    const filter = val !== 'all' ? val : undefined
    const start = view === 'week' ? weekStart : currentDate
    const end =
      view === 'week' ? addDays(weekStart, 7) : addDays(currentDate, 1)
    const rows = await getAppointments(start, end, filter)
    setAppointments(rows)
  }

  async function handleViewToggle(newView: 'day' | 'week') {
    setView(newView)
    const start = newView === 'week' ? weekStart : currentDate
    const end =
      newView === 'week' ? addDays(weekStart, 7) : addDays(currentDate, 1)
    const filter = doctorFilter !== 'all' ? doctorFilter : undefined
    const rows = await getAppointments(start, end, filter)
    setAppointments(rows)
  }

  function handleAppointmentClick(id: string) {
    setSelectedId(id)
    setModalOpen(true)
  }

  function handleSlotClick(time: string) {
    const [h, m] = time.split(':')
    router.push(
      `/appointments/new?date=${currentDate}&time=${h}:${m}`,
    )
  }

  async function handleStatusChange(id: string, status: string) {
    await updateAppointmentStatus(id, status)
    const start = view === 'week' ? weekStart : currentDate
    const end =
      view === 'week' ? addDays(weekStart, 7) : addDays(currentDate, 1)
    const filter = doctorFilter !== 'all' ? doctorFilter : undefined
    const rows = await getAppointments(start, end, filter)
    setAppointments(rows)
    setModalOpen(false)
  }

  const selectedAppointment =
    appointments.find((a) => a.id === selectedId) ?? null

  const label =
    view === 'week'
      ? formatWeekLabel(weekStart)
      : formatDateLabel(currentDate)

  const todayCount = appointments.length

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Appointments
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {todayCount} appointment{todayCount !== 1 ? 's' : ''} {view === 'day' ? 'today' : 'this week'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isMultiDoctor && (
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-[13px]">
              <button
                className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                  view === 'day'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
                onClick={() => handleViewToggle('day')}
              >
                Day
              </button>
              <button
                className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                  view === 'week'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
                onClick={() => handleViewToggle('week')}
              >
                Week
              </button>
            </div>
          )}

          {isMultiDoctor && doctors.length > 0 && (
            <Select value={doctorFilter} onValueChange={handleDoctorFilter}>
              <SelectTrigger className="h-9 w-40 text-[13px]">
                <SelectValue placeholder="All doctors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All doctors</SelectItem>
                {doctors.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button
            size="sm"
            className="gap-1.5"
            nativeButton={false} render={<Link href="/appointments/new" />}
          >
            <Plus className="w-4 h-4" />
            New
          </Button>
        </div>
      </div>

      {/* Date navigation */}
      <div className="flex items-center gap-1 mb-4">
        <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-md hover:bg-white hover:shadow-sm"
            onClick={() => navigate('prev')}
            aria-label="Previous"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className={`gap-1.5 h-7 px-3 rounded-md text-[13px] font-medium ${
              isToday ? 'text-slate-400 cursor-default' : 'hover:bg-white hover:shadow-sm'
            }`}
            onClick={goToday}
            disabled={isToday}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Today
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-md hover:bg-white hover:shadow-sm"
            onClick={() => navigate('next')}
            aria-label="Next"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <span className="text-[14px] font-semibold text-slate-800 ml-2">
          {label}
        </span>
      </div>

      {/* Calendar body */}
      <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white shadow-sm">
        {view === 'week' ? (
          <WeekGrid
            appointments={appointments}
            doctors={isMultiDoctor ? doctors : []}
            weekStart={weekStart}
            onAppointmentClick={handleAppointmentClick}
          />
        ) : (
          <DayTimeline
            appointments={appointments}
            date={currentDate}
            onSlotClick={handleSlotClick}
            onAppointmentClick={handleAppointmentClick}
          />
        )}
      </div>

      <AppointmentModal
        appointment={selectedAppointment}
        open={modalOpen}
        onOpenChange={setModalOpen}
        onStatusChange={handleStatusChange}
        userRole={user.role}
        isMultiDoctor={isMultiDoctor}
      />
    </div>
  )
}
