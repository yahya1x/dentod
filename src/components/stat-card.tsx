import { type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | number
  context?: string
  icon?: LucideIcon
  trend?: 'up' | 'down' | 'neutral'
  className?: string
}

export function StatCard({ label, value, context, icon: Icon, trend, className }: StatCardProps) {
  return (
    <div
      className={cn(
        'group relative bg-white rounded-2xl p-5 transition-all duration-200',
        'border border-slate-200/60',
        'hover:border-slate-300/80',
        className
      )}
      style={{
        boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)',
      }}
    >
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            {label}
          </span>
          <span className="text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </span>
        </div>
        {Icon && (
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center group-hover:bg-indigo-50 group-hover:border-indigo-100 transition-colors">
            <Icon size={18} className="text-slate-400 group-hover:text-indigo-500 transition-colors" strokeWidth={1.5} />
          </div>
        )}
      </div>
      {context && (
        <p className={cn(
          'mt-2 text-[12px] font-medium',
          trend === 'up' ? 'text-emerald-600' :
          trend === 'down' ? 'text-red-500' :
          'text-slate-400'
        )}>
          {context}
        </p>
      )}
    </div>
  )
}
