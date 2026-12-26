import Link from 'next/link'
import { Plus, ArrowRight } from 'lucide-react'

export function QuickActions() {
  return (
    <div className="flex flex-wrap gap-3">
      <Link
        href="/admin/tenants/new"
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-[13px] font-semibold hover:bg-indigo-700 transition-colors shadow-sm"
      >
        <Plus size={16} strokeWidth={2} />
        New Tenant
        <ArrowRight size={14} className="ml-1 opacity-60" />
      </Link>
      <Link
        href="/admin/packages/new"
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-[13px] font-semibold hover:bg-slate-50 hover:border-slate-300 transition-colors"
        style={{ boxShadow: '0 1px 2px 0 rgba(0,0,0,0.04)' }}
      >
        <Plus size={16} strokeWidth={2} />
        New Package
      </Link>
    </div>
  )
}
