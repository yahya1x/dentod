'use client'

interface BarChartProps {
  data: { name: string; count: number }[]
  color?: string
}

export function BarChart({ data, color = '#6366f1' }: BarChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 text-[13px]">
        No services booked yet
      </div>
    )
  }

  const maxVal = Math.max(...data.map((d) => d.count), 1)

  return (
    <div className="flex flex-col gap-3 justify-center h-full px-1">
      {data.map((d, i) => {
        const pct = (d.count / maxVal) * 100
        return (
          <div key={i} className="flex items-center gap-3">
            <span className="text-[11px] text-slate-500 w-24 truncate text-right shrink-0 font-medium">
              {d.name}
            </span>
            <div className="flex-1 h-7 bg-slate-100 rounded-md overflow-hidden relative">
              <div
                className="h-full rounded-md transition-all duration-700 ease-out flex items-center"
                style={{
                  width: `${Math.max(pct, 4)}%`,
                  background: `linear-gradient(90deg, ${color}cc, ${color})`,
                }}
              >
                <span className="text-[11px] font-bold text-white pl-2.5 drop-shadow-sm">
                  {d.count}
                </span>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
