'use client'

import { useState } from 'react'
import { Mail, MailOpen, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { markAsRead, markAsUnread, deleteSubmission } from './actions'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { cn } from '@/lib/utils'

interface Submission {
  id: string
  name: string
  email: string
  phone: string
  message: string
  clinicName: string | null
  read: boolean
  createdAt: Date
}

export function ContactList({ submissions }: { submissions: Submission[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  function toggle(id: string) {
    if (expandedId === id) {
      setExpandedId(null)
    } else {
      setExpandedId(id)
      // Auto-mark as read when expanded
      const sub = submissions.find((s) => s.id === id)
      if (sub && !sub.read) {
        markAsRead(id)
      }
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    await deleteSubmission(deleteId)
    setDeleteId(null)
    setExpandedId(null)
  }

  if (submissions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200/60 bg-white p-12 text-center" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
        <Mail className="mx-auto text-slate-300" size={40} />
        <h3 className="mt-4 text-lg font-semibold text-slate-900">No submissions yet</h3>
        <p className="mt-1 text-[14px] text-slate-500">Contact form submissions will appear here.</p>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-3">
        {submissions.map((sub) => {
          const isExpanded = expandedId === sub.id
          return (
            <div
              key={sub.id}
              className={cn(
                'rounded-2xl border bg-white transition-all',
                sub.read ? 'border-slate-200/60' : 'border-indigo-200 bg-indigo-50/30'
              )}
              style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
            >
              <button
                onClick={() => toggle(sub.id)}
                className="flex w-full items-center gap-3 px-5 py-4 text-left"
              >
                {sub.read ? (
                  <MailOpen className="shrink-0 text-slate-400" size={18} />
                ) : (
                  <Mail className="shrink-0 text-indigo-500" size={18} />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn('text-[14px] truncate', sub.read ? 'font-medium text-slate-700' : 'font-semibold text-slate-900')}>
                      {sub.name}
                    </span>
                    {sub.clinicName && (
                      <span className="text-[12px] text-slate-400 truncate hidden sm:inline">
                        {sub.clinicName}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-slate-500 truncate mt-0.5">{sub.message}</p>
                </div>
                <span className="text-[12px] text-slate-400 shrink-0 hidden sm:block">
                  {new Date(sub.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                {isExpanded ? <ChevronUp size={16} className="text-slate-400 shrink-0" /> : <ChevronDown size={16} className="text-slate-400 shrink-0" />}
              </button>

              {isExpanded && (
                <div className="border-t border-slate-100 px-5 py-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Email</span>
                      <p className="text-[14px] text-slate-700 mt-0.5">
                        <a href={`mailto:${sub.email}`} className="text-teal-600 hover:text-teal-700">{sub.email}</a>
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Phone</span>
                      <p className="text-[14px] text-slate-700 mt-0.5">
                        <a href={`tel:${sub.phone}`} className="text-teal-600 hover:text-teal-700">{sub.phone}</a>
                      </p>
                    </div>
                    {sub.clinicName && (
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Clinic</span>
                        <p className="text-[14px] text-slate-700 mt-0.5">{sub.clinicName}</p>
                      </div>
                    )}
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Message</span>
                    <p className="text-[14px] text-slate-700 mt-1 leading-relaxed whitespace-pre-wrap">{sub.message}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => sub.read ? markAsUnread(sub.id) : markAsRead(sub.id)}
                      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
                    >
                      {sub.read ? <Mail size={14} /> : <MailOpen size={14} />}
                      {sub.read ? 'Mark unread' : 'Mark read'}
                    </button>
                    <button
                      onClick={() => setDeleteId(sub.id)}
                      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Submission"
        description="This will permanently delete this contact submission. This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
      />
    </>
  )
}
