'use client'

const STATUS_COLORS: Record<string, string> = {
  completed: '#10b981',
  confirmed: '#3b82f6',
  scheduled: '#f59e0b',
  cancelled: '#94a3b8',
}

const STATUS_LABELS: Record<string, string> = {
  completed: 'Completed',
  confirmed: 'Confirmed',
  scheduled: 'Scheduled',
  cancelled: 'Cancelled',
}

interface DonutChartProps {
  data: { status: string; count: number }[]
}

export function DonutChart({ data }: DonutChartProps) {
  const total = data.reduce((s, d) => s + d.count, 0)

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-400 text-sm">
        <svg width="120" height="120" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="50" fill="none" stroke="#e2e8f0" strokeWidth="14" />
        </svg>
        <span className="mt-3 text-[13px]">No data yet</span>
      </div>
    )
  }

  const radius = 50
  const circumference = 2 * Math.PI * radius
  let offset = 0

  const segments = data.map((d) => {
    const pct = d.count / total
    const dashArray = pct * circumference
    const dashOffset = -offset * circumference
    offset += pct
    return { ...d, dashArray, dashOffset, pct }
  })

  return (
    <div className="flex items-center gap-6">
      <div className="relative shrink-0">
        <svg width="140" height="140" viewBox="0 0 140 140" className="transform -rotate-90">
          {segments.map((seg, i) => (
            <circle
              key={i}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={STATUS_COLORS[seg.status] ?? '#94a3b8'}
              strokeWidth="16"
              strokeDasharray={`${seg.dashArray} ${circumference - seg.dashArray}`}
              strokeDashoffset={seg.dashOffset}
              strokeLinecap="round"
              className="transition-all duration-700"
              style={{ animationDelay: `${i * 100}ms` }}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-slate-900">{total}</span>
          <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Total</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {segments.map((seg) => (
          <div key={seg.status} className="flex items-center gap-2">
            <div
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: STATUS_COLORS[seg.status] ?? '#94a3b8' }}
            />
            <span className="text-[12px] text-slate-600 min-w-[70px]">
              {STATUS_LABELS[seg.status] ?? seg.status}
            </span>
            <span className="text-[12px] font-semibold text-slate-900">{seg.count}</span>
            <span className="text-[11px] text-slate-400">({Math.round(seg.pct * 100)}%)</span>
          </div>
        ))}
      </div>
    </div>
  )
}
