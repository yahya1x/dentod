'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Pencil, Trash2, FileText, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/empty-state'
import { PostOpTemplateForm } from './postop-template-form'
import { deletePostOpTemplate } from '@/app/(tenant)/settings/postop-actions'
import type { PostOpTemplateRow } from '@/app/(tenant)/settings/postop-actions'

interface ServiceOption {
  id: string
  name: string
}

interface PostOpTemplatesProps {
  templates: PostOpTemplateRow[]
  services: ServiceOption[]
}

function TemplateCard({
  template,
  services,
  onRefresh,
}: {
  template: PostOpTemplateRow
  services: ServiceOption[]
  onRefresh: () => void
}) {
  const [editOpen, setEditOpen] = useState(false)
  const [, startTransition] = useTransition()

  function handleDelete() {
    if (!confirm(`Delete template "${template.title}"?`)) return
    startTransition(async () => {
      await deletePostOpTemplate(template.id)
      onRefresh()
    })
  }

  const preview = template.content.length > 120
    ? template.content.slice(0, 120).trimEnd() + '...'
    : template.content

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/60 p-4"
      style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-[14px] font-semibold text-slate-900">{template.title}</p>
            {template.is_default && (
              <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 text-[11px] gap-1">
                <Star className="w-2.5 h-2.5" />
                Default
              </Badge>
            )}
            {template.service_name && (
              <Badge variant="outline" className="text-[11px] text-slate-500">
                {template.service_name}
              </Badge>
            )}
          </div>
          <p className="text-[12px] text-slate-500 mt-1.5 leading-relaxed whitespace-pre-wrap">
            {preview}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0"
            onClick={() => setEditOpen(true)}
            title="Edit"
          >
            <Pencil className="w-3.5 h-3.5" />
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
        </div>
      </div>

      <PostOpTemplateForm
        template={template}
        services={services}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSave={onRefresh}
      />
    </div>
  )
}

export function PostOpTemplates({ templates, services }: PostOpTemplatesProps) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)

  function handleRefresh() {
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Post-Op Templates</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Reusable post-operative instruction templates for common procedures
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          Add Template
        </Button>
      </div>

      {templates.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No templates yet"
          description="Create reusable post-operative instruction templates to save time."
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Add Template
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {templates.map((t) => (
            <TemplateCard
              key={t.id}
              template={t}
              services={services}
              onRefresh={handleRefresh}
            />
          ))}
        </div>
      )}

      <PostOpTemplateForm
        services={services}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSave={handleRefresh}
      />
    </div>
  )
}
