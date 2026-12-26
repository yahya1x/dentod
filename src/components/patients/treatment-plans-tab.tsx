'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, ChevronDown, ChevronUp, Pencil, Activity } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/empty-state'
import { TreatmentPlanForm } from './treatment-plan-form'
import { TreatmentSessionList } from './treatment-session-list'
import { getTreatmentSessions } from '@/app/(tenant)/patients/[id]/treatment-actions'
import type { TreatmentPlanRow, TreatmentSessionRow } from '@/app/(tenant)/patients/[id]/treatment-actions'
import type { AppointmentDetailRow } from '@/app/(tenant)/patients/[id]/actions'

interface TreatmentPlansTabProps {
  patientId: string
  plans: TreatmentPlanRow[]
  appointments: AppointmentDetailRow[]
}

function planStatusBadge(status: string) {
  switch (status) {
    case 'draft':
      return <Badge className="bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-100">Draft</Badge>
    case 'active':
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">Active</Badge>
    case 'completed':
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">Completed</Badge>
    case 'cancelled':
      return <Badge className="bg-red-100 text-red-600 border-red-200 hover:bg-red-100">Cancelled</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

function PlanCard({
  plan,
  appointments,
  onRefresh,
}: {
  plan: TreatmentPlanRow
  appointments: AppointmentDetailRow[]
  onRefresh: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [sessions, setSessions] = useState<TreatmentSessionRow[]>([])
  const [loadedSessions, setLoadedSessions] = useState(false)
  const [, startTransition] = useTransition()

  const pct =
    plan.total_sessions > 0
      ? Math.round((plan.completed_sessions / plan.total_sessions) * 100)
      : 0

  function handleExpand() {
    const next = !expanded
    setExpanded(next)
    if (next && !loadedSessions) {
      startTransition(async () => {
        const rows = await getTreatmentSessions(plan.id)
        setSessions(rows)
        setLoadedSessions(true)
      })
    }
  }

  function handleRefresh() {
    startTransition(async () => {
      const rows = await getTreatmentSessions(plan.id)
      setSessions(rows)
      onRefresh()
    })
  }

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden"
      style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
    >
      {/* Card header */}
      <div className="px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-[14px] font-semibold text-slate-900 truncate">{plan.title}</h4>
              {planStatusBadge(plan.status)}
            </div>

            {plan.description && (
              <p className="text-[12px] text-slate-500 mt-1 line-clamp-2">{plan.description}</p>
            )}

            {/* Progress bar */}
            <div className="mt-3 space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>
                  {plan.completed_sessions}/{plan.total_sessions} sessions
                  {plan.doctor_name ? ` · Dr. ${plan.doctor_name}` : ''}
                </span>
                <span>{pct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    backgroundColor:
                      plan.status === 'completed'
                        ? '#10b981'
                        : plan.status === 'cancelled'
                        ? '#ef4444'
                        : '#6366f1',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={() => setEditOpen(true)}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={handleExpand}
            >
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Expanded sessions */}
      {expanded && (
        <div className="px-5 pb-5 border-t border-slate-100">
          <TreatmentSessionList
            planId={plan.id}
            sessions={sessions}
            appointments={appointments}
            onRefresh={handleRefresh}
            totalSessions={plan.total_sessions}
            completedSessions={plan.completed_sessions}
          />
        </div>
      )}

      {/* Edit dialog */}
      <TreatmentPlanForm
        patientId={plan.patient_id}
        plan={plan}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSave={onRefresh}
      />
    </div>
  )
}

export function TreatmentPlansTab({
  patientId,
  plans,
  appointments,
}: TreatmentPlansTabProps) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)

  function handleRefresh() {
    router.refresh()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-[13px] text-slate-500">
          {plans.length} plan{plans.length !== 1 ? 's' : ''}
        </p>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          New Treatment Plan
        </Button>
      </div>

      {plans.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No treatment plans yet"
          description="Create a treatment plan to track sessions and progress."
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              New Treatment Plan
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              appointments={appointments}
              onRefresh={handleRefresh}
            />
          ))}
        </div>
      )}

      <TreatmentPlanForm
        patientId={patientId}
        plan={null}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSave={handleRefresh}
      />
    </div>
  )
}
