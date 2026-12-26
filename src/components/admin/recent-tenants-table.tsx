'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, Plus } from 'lucide-react'

interface Tenant {
  id: string
  name: string
  subdomain: string
  active: boolean
  createdAt: Date
  package: { name: string }
}

interface RecentTenantsTableProps {
  tenants: Tenant[]
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
}

function relativeTime(date: Date): string {
  const diff = Date.now() - new Date(date).getTime()
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (seconds < 60) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  if (days < 30) return `${Math.floor(days / 7)}w ago`
  return `${Math.floor(days / 30)}mo ago`
}

const COLORS = [
  'from-indigo-400 to-indigo-600',
  'from-emerald-400 to-emerald-600',
  'from-amber-400 to-amber-600',
  'from-rose-400 to-rose-600',
  'from-cyan-400 to-cyan-600',
]

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? 'localhost'

export function RecentTenantsTable({ tenants }: RecentTenantsTableProps) {
  const router = useRouter()

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden"
      style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
    >
      <div className="flex items-center justify-between px-6 py-4">
        <h2 className="text-[15px] font-semibold text-slate-900">Recent Tenants</h2>
        <Link
          href="/admin/tenants"
          className="flex items-center gap-1 text-[13px] text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
        >
          View all
          <ArrowUpRight size={14} />
        </Link>
      </div>

      {tenants.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/60 flex items-center justify-center mb-4">
            <Plus size={20} className="text-slate-400" />
          </div>
          <p className="text-[15px] font-semibold text-slate-900">No tenants yet</p>
          <p className="mt-1 text-[13px] text-slate-400">
            Get started by{' '}
            <Link href="/admin/tenants/new" className="text-indigo-600 hover:text-indigo-700 font-medium">
              creating your first tenant
            </Link>
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {tenants.map((tenant, i) => (
            <div
              key={tenant.id}
              onClick={() => router.push(`/admin/tenants/${tenant.id}`)}
              className="flex items-center gap-4 px-6 py-3.5 hover:bg-slate-50/80 cursor-pointer transition-colors"
            >
              <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${COLORS[i % COLORS.length]} flex items-center justify-center shrink-0 shadow-sm`}>
                <span className="text-white text-xs font-bold">{getInitials(tenant.name)}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold text-slate-900 truncate">{tenant.name}</div>
                <div className="text-[11px] text-slate-400 font-mono">{tenant.subdomain}.{ROOT_DOMAIN}</div>
              </div>
              <div className="hidden sm:block">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-slate-100 text-[11px] font-medium text-slate-600">
                  {tenant.package.name}
                </span>
              </div>
              <div className="hidden sm:block">
                {tenant.active ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                    Inactive
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400 tabular-nums">{relativeTime(tenant.createdAt)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
