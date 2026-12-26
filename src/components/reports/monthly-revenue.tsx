'use client'

import { useState, useEffect, useTransition } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { getMonthlyRevenue } from '@/app/(tenant)/reports/actions'
import { generateCSV, downloadCSV } from '@/lib/csv-export'
import type { MonthlyRevenueData } from '@/app/(tenant)/reports/actions'

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export function MonthlyRevenue() {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth() + 1)
  const [data, setData] = useState<MonthlyRevenueData | null>(null)
  const [pending, startTransition] = useTransition()

  function load(y: number, m: number) {
    startTransition(async () => {
      try {
        const result = await getMonthlyRevenue(y, m)
        setData(result)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load report')
      }
    })
  }

  useEffect(() => {
    load(year, month)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleYearChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const y = parseInt(e.target.value)
    setYear(y)
    load(y, month)
  }

  function handleMonthChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const m = parseInt(e.target.value)
    setMonth(m)
    load(year, m)
  }

  function handleExport() {
    if (!data) return
    const csv = generateCSV(
      ['Service', 'Invoices', 'Revenue'],
      data.by_service.map((r) => [r.service_name, r.count, r.total]),
    )
    downloadCSV(csv, `revenue-${year}-${String(month).padStart(2, '0')}-by-service.csv`)
  }

  const currentYears = Array.from({ length: 5 }, (_, i) => today.getFullYear() - i)

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <select
          value={month}
          onChange={handleMonthChange}
          className="h-9 px-3 rounded-lg border border-slate-200 text-[13px] bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {MONTHS.map((name, i) => (
            <option key={i + 1} value={i + 1}>{name}</option>
          ))}
        </select>
        <select
          value={year}
          onChange={handleYearChange}
          className="h-9 px-3 rounded-lg border border-slate-200 text-[13px] bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {currentYears.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        {data && (
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </Button>
        )}
      </div>

      {pending && (
        <div className="flex items-center gap-2 text-[13px] text-slate-400">
          <span className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          Loading...
        </div>
      )}

      {data && !pending && (
        <>
          {/* Stat Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-1">
              Total Revenue — {MONTHS[month - 1]} {year}
            </p>
            <p className="text-3xl font-bold text-slate-900">{fmt(data.total_revenue)}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* By Service */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100">
                <h3 className="text-[12px] font-semibold uppercase tracking-widest text-slate-400">By Service</h3>
              </div>
              {data.by_service.length === 0 ? (
                <p className="text-[13px] text-slate-400 px-5 py-4">No data for this period.</p>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50/60 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      <th className="text-left px-5 py-2">Service</th>
                      <th className="text-center px-3 py-2">Count</th>
                      <th className="text-right px-5 py-2">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.by_service.map((row, i) => (
                      <tr key={i} className="text-[13px]">
                        <td className="px-5 py-2.5 text-slate-800">{row.service_name}</td>
                        <td className="px-3 py-2.5 text-center text-slate-500">{row.count}</td>
                        <td className="px-5 py-2.5 text-right font-semibold text-slate-900">{fmt(row.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* By Doctor */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100">
                <h3 className="text-[12px] font-semibold uppercase tracking-widest text-slate-400">By Doctor</h3>
              </div>
              {data.by_doctor.length === 0 ? (
                <p className="text-[13px] text-slate-400 px-5 py-4">No data for this period.</p>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50/60 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      <th className="text-left px-5 py-2">Doctor</th>
                      <th className="text-center px-3 py-2">Count</th>
                      <th className="text-right px-5 py-2">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.by_doctor.map((row, i) => (
                      <tr key={i} className="text-[13px]">
                        <td className="px-5 py-2.5 text-slate-800">{row.doctor_name}</td>
                        <td className="px-3 py-2.5 text-center text-slate-500">{row.count}</td>
                        <td className="px-5 py-2.5 text-right font-semibold text-slate-900">{fmt(row.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
