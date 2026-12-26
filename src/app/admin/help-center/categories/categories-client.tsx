'use client'

import { useState } from 'react'
import { Pencil, Trash2, Plus, BookOpen } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { getHelpIcon, getColorTheme } from '@/components/help/help-theme'
import { cn } from '@/lib/utils'
import { CategoryDialog, type CategoryRow } from './category-dialog'
import { deleteCategory } from '../actions'

export function CategoriesClient({ categories }: { categories: CategoryRow[] }) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CategoryRow | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  function openCreate() {
    setEditing(undefined)
    setDialogOpen(true)
  }

  function openEdit(category: CategoryRow) {
    setEditing(category)
    setDialogOpen(true)
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    const result = await deleteCategory(deleteTarget.id)
    setDeleting(false)
    if ('error' in result) {
      toast.error(result.error)
      return
    }
    toast.success('Category deleted')
    setDeleteTarget(null)
  }

  return (
    <div>
      <PageHeader
        title="Categories"
        description="Group your help articles into browsable categories."
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
        }
      />

      {categories.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/60 bg-white p-12 text-center">
          <BookOpen className="mx-auto text-slate-300" size={40} />
          <h3 className="mt-4 text-lg font-semibold text-slate-900">
            No categories yet
          </h3>
          <p className="mt-1 text-[14px] text-slate-500">
            Create your first category to start organizing help articles.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {categories.map((category) => {
            const Icon = getHelpIcon(category.icon)
            const theme = getColorTheme(category.color)
            return (
              <div
                key={category.id}
                className="flex items-center gap-4 rounded-2xl border border-slate-200/60 bg-white px-5 py-4"
                style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
              >
                <div
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                    theme.bg,
                  )}
                >
                  <Icon className={theme.text} size={22} strokeWidth={1.8} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[15px] font-semibold text-slate-900">
                      {category.title}
                    </span>
                    {!category.isActive && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                        Hidden
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[13px] text-slate-500">
                    {category.description}
                  </p>
                </div>
                <span className="hidden shrink-0 text-[12px] text-slate-400 sm:block">
                  {category.articleCount} article
                  {category.articleCount === 1 ? '' : 's'}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(category)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(category)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        category={editing}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete category"
        description={`Delete "${deleteTarget?.title}"? This can't be undone.`}
        confirmText="Delete"
        variant="destructive"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  )
}
