'use client'

interface AreaChartProps {
  data: { label: string; count: number }[]
  color?: string
}

export function AreaChart({ data, color = '#6366f1' }: AreaChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 text-[13px]">
        No data yet
      </div>
    )
  }

  const maxVal = Math.max(...data.map((d) => d.count), 1)
  const w = 360
  const h = 140
  const padX = 32
  const padTop = 12
  const padBottom = 28
  const chartW = w - padX * 2
  const chartH = h - padTop - padBottom

  const points = data.map((d, i) => ({
    x: padX + (i / (data.length - 1 || 1)) * chartW,
    y: padTop + chartH - (d.count / maxVal) * chartH,
    ...d,
  }))

  // Smooth curve path
  function catmullRom(pts: typeof points): string {
    if (pts.length < 2) return `M ${pts[0].x} ${pts[0].y}`
    let path = `M ${pts[0].x} ${pts[0].y}`
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)]
      const p1 = pts[i]
      const p2 = pts[i + 1]
      const p3 = pts[Math.min(pts.length - 1, i + 2)]
      const cp1x = p1.x + (p2.x - p0.x) / 6
      const cp1y = p1.y + (p2.y - p0.y) / 6
      const cp2x = p2.x - (p3.x - p1.x) / 6
      const cp2y = p2.y - (p3.y - p1.y) / 6
      path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`
    }
    return path
  }

  const linePath = catmullRom(points)
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padTop + chartH} L ${points[0].x} ${padTop + chartH} Z`

  // Grid lines
  const gridLines = 4
  const gridVals = Array.from({ length: gridLines }, (_, i) => Math.round((maxVal / (gridLines - 1)) * i))

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color} stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {gridVals.map((val, i) => {
        const y = padTop + chartH - (val / maxVal) * chartH
        return (
          <g key={i}>
            <line x1={padX} y1={y} x2={w - padX} y2={y} stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3 3" />
            <text x={padX - 6} y={y + 3} textAnchor="end" className="text-[9px] fill-slate-400">{val}</text>
          </g>
        )
      })}

      {/* Area fill */}
      <path d={areaPath} fill="url(#areaGrad)" />

      {/* Line */}
      <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Data points */}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill="white" stroke={color} strokeWidth="2" />
          {/* Day label */}
          <text x={p.x} y={h - 6} textAnchor="middle" className="text-[10px] fill-slate-500 font-medium">
            {p.label}
          </text>
          {/* Value label on hover area */}
          {p.count > 0 && (
            <text x={p.x} y={p.y - 10} textAnchor="middle" className="text-[10px] fill-slate-600 font-semibold">
              {p.count}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}
