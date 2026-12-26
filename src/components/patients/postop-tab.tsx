'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, ChevronDown, ChevronUp, Printer, Trash2, Mail, ClipboardList } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/empty-state'
import { PostOpForm } from './postop-form'
import { PostOpPrint } from './postop-print'
import { deletePostOpInstruction } from '@/app/(tenant)/patients/[id]/postop-actions'
import type { PostOpInstructionRow, PostOpTemplateLite } from '@/app/(tenant)/patients/[id]/postop-actions'
import type { AppointmentDetailRow } from '@/app/(tenant)/patients/[id]/actions'

interface PostOpTabProps {
  patientId: string
  patientName: string
  clinicName: string
  instructions: PostOpInstructionRow[]
  templates: PostOpTemplateLite[]
  appointments: AppointmentDetailRow[]
}

function formatDate(ts: string) {
  return new Date(ts).toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function InstructionCard({
  instruction,
  patientName,
  clinicName,
  onRefresh,
}: {
  instruction: PostOpInstructionRow
  patientName: string
  clinicName: string
  onRefresh: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [printOpen, setPrintOpen] = useState(false)
  const [, startTransition] = useTransition()

  const preview = instruction.content.length > 100
    ? instruction.content.slice(0, 100).trimEnd() + '...'
    : instruction.content

  function handleDelete() {
    if (!confirm('Delete these post-op instructions?')) return
    startTransition(async () => {
      await deletePostOpInstruction(instruction.id)
      onRefresh()
    })
  }

  function handleEmail() {
    toast.info('Email integration coming soon')
  }

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden"
      style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
    >
      <div className="px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-[14px] font-semibold text-slate-900">
                {formatDate(instruction.created_at)}
              </p>
              {instruction.template_title ? (
                <Badge variant="outline" className="text-[11px] text-slate-500">
                  {instruction.template_title}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[11px] text-slate-400">
                  Custom
                </Badge>
              )}
            </div>
            {!expanded && (
              <p className="text-[12px] text-slate-500 mt-1.5 whitespace-pre-wrap leading-relaxed">
                {preview}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={() => setPrintOpen(true)}
              title="Print"
            >
              <Printer className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0 text-slate-400 hover:text-blue-500"
              onClick={handleEmail}
              title="Email to Patient"
            >
              <Mail className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0 text-slate-400 hover:text-red-500"
              onClick={handleDelete}
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={() => setExpanded((v) => !v)}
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

      {/* Expanded full content */}
      {expanded && (
        <div className="px-5 pb-5 border-t border-slate-100">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mt-3 mb-2">
            Instructions
          </p>
          <p className="text-[13px] text-slate-700 whitespace-pre-wrap leading-relaxed">
            {instruction.content}
          </p>
          {instruction.appointment_date && (
            <p className="text-[11px] text-slate-400 mt-3">
              Linked appointment: {formatDate(instruction.appointment_date)}
            </p>
          )}
        </div>
      )}

      <PostOpPrint
        instruction={instruction}
        patientName={patientName}
        clinicName={clinicName}
        open={printOpen}
        onOpenChange={setPrintOpen}
      />
    </div>
  )
}

export function PostOpTab({
  patientId,
  patientName,
  clinicName,
  instructions,
  templates,
  appointments,
}: PostOpTabProps) {
  const router = useRouter()
  const [issueOpen, setIssueOpen] = useState(false)

  function handleRefresh() {
    router.refresh()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-[13px] text-slate-500">
          {instructions.length} instruction set{instructions.length !== 1 ? 's' : ''}
        </p>
        <Button size="sm" onClick={() => setIssueOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          Issue Post-Op
        </Button>
      </div>

      {instructions.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No post-op instructions issued"
          description="Issue post-operative care instructions to this patient after procedures."
          action={
            <Button size="sm" onClick={() => setIssueOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Issue Post-Op
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {instructions.map((ins) => (
            <InstructionCard
              key={ins.id}
              instruction={ins}
              patientName={patientName}
              clinicName={clinicName}
              onRefresh={handleRefresh}
            />
          ))}
        </div>
      )}

      <PostOpForm
        patientId={patientId}
        templates={templates}
        appointments={appointments}
        open={issueOpen}
        onOpenChange={setIssueOpen}
        onSave={handleRefresh}
      />
    </div>
  )
}
