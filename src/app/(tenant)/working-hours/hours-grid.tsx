'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useTenant } from '@/components/tenant/tenant-context'
import { saveWorkingHours, type WorkingHourEntry, type WorkingHourRow, type DoctorRow } from './actions'

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function defaultHours(): WorkingHourEntry[] {
  return Array.from({ length: 7 }, (_, i) => ({
    dayOfWeek: i,
    startTime: '09:00',
    endTime: '17:00',
    isActive: i >= 1 && i <= 5, // Mon-Fri active, Sat-Sun off
  }))
}

function rowsToEntries(rows: WorkingHourRow[], doctorId: string | null): WorkingHourEntry[] {
  const base = defaultHours()
  const filtered = rows.filter((r) =>
    doctorId === null ? r.doctor_id === null : r.doctor_id === doctorId,
  )
  if (filtered.length === 0) return base

  return base.map((entry) => {
    const match = filtered.find((r) => r.day_of_week === entry.dayOfWeek)
    if (!match) return entry
    return {
      dayOfWeek: entry.dayOfWeek,
      startTime: match.start_time,
      endTime: match.end_time,
      isActive: match.is_active,
    }
  })
}

interface DayRowProps {
  entry: WorkingHourEntry
  onChange: (updated: WorkingHourEntry) => void
  primaryColor: string
}

function DayRow({ entry, onChange, primaryColor }: DayRowProps) {
  return (
    <div className={`flex items-center gap-4 py-3 px-4 rounded-lg border transition-colors ${entry.isActive ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100'}`}>
      {/* Day name */}
      <span className="w-24 text-sm font-medium text-slate-700 shrink-0">{DAY_NAMES[entry.dayOfWeek]}</span>

      {/* Time inputs */}
      <div className="flex items-center gap-2 flex-1">
        <input
          type="time"
          value={entry.startTime}
          disabled={!entry.isActive}
          onChange={(e) => onChange({ ...entry, startTime: e.target.value })}
          className="h-8 rounded-md border border-slate-200 px-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-0 transition-colors"
          style={{ ['--focus-ring' as string]: primaryColor }}
          aria-label={`${DAY_NAMES[entry.dayOfWeek]} start time`}
        />
        <span className="text-slate-400 text-sm">to</span>
        <input
          type="time"
          value={entry.endTime}
          disabled={!entry.isActive}
          onChange={(e) => onChange({ ...entry, endTime: e.target.value })}
          className="h-8 rounded-md border border-slate-200 px-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-0 transition-colors"
          aria-label={`${DAY_NAMES[entry.dayOfWeek]} end time`}
        />
      </div>

      {/* Day off toggle */}
      <div className="flex items-center gap-2 shrink-0">
        <Switch
          id={`dayoff-${entry.dayOfWeek}`}
          checked={!entry.isActive}
          onCheckedChange={(checked) => onChange({ ...entry, isActive: !checked })}
          aria-label={`${DAY_NAMES[entry.dayOfWeek]} day off`}
        />
        <Label
          htmlFor={`dayoff-${entry.dayOfWeek}`}
          className="text-xs text-slate-500 cursor-pointer w-12"
        >
          {entry.isActive ? 'Open' : 'Day off'}
        </Label>
      </div>
    </div>
  )
}

interface TabPanelProps {
  doctorId: string | null
  rows: WorkingHourRow[]
  primaryColor: string
}

function TabPanel({ doctorId, rows, primaryColor }: TabPanelProps) {
  const [entries, setEntries] = useState<WorkingHourEntry[]>(() =>
    rowsToEntries(rows, doctorId),
  )
  const [pending, startTransition] = useTransition()

  function updateEntry(updated: WorkingHourEntry) {
    setEntries((prev) =>
      prev.map((e) => (e.dayOfWeek === updated.dayOfWeek ? updated : e)),
    )
  }

  function handleSave() {
    startTransition(async () => {
      try {
        await saveWorkingHours(doctorId, entries)
        toast.success('Working hours saved')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save working hours')
      }
    })
  }

  return (
    <div className="space-y-3">
      {/* Column headers */}
      <div className="flex items-center gap-4 px-4 mb-1">
        <span className="w-24 text-xs font-semibold uppercase tracking-wider text-slate-400">Day</span>
        <span className="flex-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Hours</span>
        <span className="w-24 text-xs font-semibold uppercase tracking-wider text-slate-400">Status</span>
      </div>

      {/* Day rows */}
      <div className="space-y-2">
        {entries.map((entry) => (
          <DayRow
            key={entry.dayOfWeek}
            entry={entry}
            onChange={updateEntry}
            primaryColor={primaryColor}
          />
        ))}
      </div>

      {/* Save button */}
      <div className="pt-3 flex justify-end">
        <Button
          onClick={handleSave}
          disabled={pending}
          className="min-w-[100px]"
          style={{ backgroundColor: primaryColor }}
        >
          {pending ? (
            <span className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
              Saving…
            </span>
          ) : 'Save hours'}
        </Button>
      </div>
    </div>
  )
}

interface HoursGridProps {
  rows: WorkingHourRow[]
  doctors: DoctorRow[]
}

export function HoursGrid({ rows, doctors }: HoursGridProps) {
  const { primaryColor } = useTenant()

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 p-6" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
      <Tabs defaultValue="clinic" className="space-y-6">
        <TabsList className="h-9 p-0.5 bg-muted rounded-lg flex-wrap gap-0.5">
          <TabsTrigger value="clinic" className="text-sm">
            Clinic Default
          </TabsTrigger>
          {doctors.map((doc) => (
            <TabsTrigger key={doc.id} value={doc.id} className="text-sm">
              {doc.name}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="clinic" className="mt-6">
          <div className="space-y-1 mb-4">
            <h2 className="text-sm font-semibold text-slate-800">Clinic Default Hours</h2>
            <p className="text-xs text-slate-400">
              Used when no doctor-specific hours are set
            </p>
          </div>
          <TabPanel doctorId={null} rows={rows} primaryColor={primaryColor} />
        </TabsContent>

        {doctors.map((doc) => (
          <TabsContent key={doc.id} value={doc.id} className="mt-6">
            <div className="space-y-1 mb-4">
              <h2 className="text-sm font-semibold text-slate-800">{doc.name}</h2>
              <p className="text-xs text-slate-400">
                Individual schedule overrides clinic default for this doctor
              </p>
            </div>
            <TabPanel doctorId={doc.id} rows={rows} primaryColor={primaryColor} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
