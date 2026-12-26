export interface WorkingHourSlot {
  dayOfWeek: number   // 0=Sunday, 1=Monday, ...
  startTime: string   // "09:00"
  endTime: string     // "17:00"
  isActive: boolean
}

export interface ExistingAppointment {
  startsAt: Date
  endsAt: Date
}

export interface TimeSlot {
  start: string       // "09:00"
  end: string         // "09:30"
  available: boolean
}

/**
 * Generate available slots for a given date.
 * Pure function — no DB calls.
 *
 * @param workingHours - working hours for the relevant doctor (or clinic default)
 * @param appointments - existing appointments on this date for this doctor
 * @param date - the date to check (YYYY-MM-DD string)
 * @param durationMin - service duration in minutes (default 30)
 * @param slotIntervalMin - slot interval in minutes (default 30)
 * @returns array of TimeSlot objects
 */
export function getAvailableSlots(
  workingHours: WorkingHourSlot[],
  appointments: ExistingAppointment[],
  date: string,
  durationMin: number = 30,
  slotIntervalMin: number = 30,
): TimeSlot[] {
  // 1. Get the day of week for `date`
  const dateObj = new Date(date + 'T00:00:00')
  const dow = dateObj.getDay()

  // 2. Find active working hours for this day
  const todayHours = workingHours.filter(
    (wh) => wh.dayOfWeek === dow && wh.isActive,
  )
  if (todayHours.length === 0) return []

  // 3. For each working hour range, generate slots at `slotIntervalMin` intervals
  const slots: TimeSlot[] = []

  for (const wh of todayHours) {
    const [startH, startM] = wh.startTime.split(':').map(Number)
    const [endH, endM] = wh.endTime.split(':').map(Number)
    const startMinutes = startH * 60 + startM
    const endMinutes = endH * 60 + endM

    for (let m = startMinutes; m + durationMin <= endMinutes; m += slotIntervalMin) {
      const slotStart = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
      const slotEndMin = m + durationMin
      const slotEnd = `${String(Math.floor(slotEndMin / 60)).padStart(2, '0')}:${String(slotEndMin % 60).padStart(2, '0')}`

      // 4. Check overlap with existing appointments
      const slotStartDate = new Date(`${date}T${slotStart}:00`)
      const slotEndDate = new Date(`${date}T${slotEnd}:00`)

      const hasConflict = appointments.some((appt) => {
        return appt.startsAt < slotEndDate && appt.endsAt > slotStartDate
      })

      slots.push({
        start: slotStart,
        end: slotEnd,
        available: !hasConflict,
      })
    }
  }

  return slots
}
