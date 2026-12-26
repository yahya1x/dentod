'use client'

import { useMemo, useState } from 'react'
import { Pencil, Trash2, Plus, FileText, Eye, Search } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { cn } from '@/lib/utils'
import {
  ArticleDialog,
  type ArticleRow,
  type CategoryOption,
} from './article-dialog'
import { deleteArticle } from '../actions'

interface ArticlesClientProps {
  articles: ArticleRow[]
  categories: CategoryOption[]
}

export function ArticlesClient({ articles, categories }: ArticlesClientProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ArticleRow | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<ArticleRow | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return articles
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.categoryTitle.toLowerCase().includes(q),
    )
  }, [articles, query])

  function openCreate() {
    setEditing(undefined)
    setDialogOpen(true)
  }

  function openEdit(article: ArticleRow) {
    setEditing(article)
    setDialogOpen(true)
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    const result = await deleteArticle(deleteTarget.id)
    setDeleting(false)
    if ('error' in result) {
      toast.error(result.error)
      return
    }
    toast.success('Article deleted')
    setDeleteTarget(null)
  }

  const canCreate = categories.length > 0

  return (
    <div>
      <PageHeader
        title="Articles"
        description="Write and publish help articles using Markdown."
        action={
          <Button size="sm" onClick={openCreate} disabled={!canCreate}>
            <Plus className="h-4 w-4" />
            Add Article
          </Button>
        }
      />

      {!canCreate ? (
        <div className="rounded-2xl border border-slate-200/60 bg-white p-12 text-center">
          <FileText className="mx-auto text-slate-300" size={40} />
          <h3 className="mt-4 text-lg font-semibold text-slate-900">
            Create a category first
          </h3>
          <p className="mt-1 text-[14px] text-slate-500">
            Articles must belong to a category. Add one under the Categories tab.
          </p>
        </div>
      ) : (
        <>
          {articles.length > 0 && (
            <div className="relative mb-4 max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={16}
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search articles..."
                className="h-9 pl-9 text-[13px]"
              />
            </div>
          )}

          {articles.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/60 bg-white p-12 text-center">
              <FileText className="mx-auto text-slate-300" size={40} />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                No articles yet
              </h3>
              <p className="mt-1 text-[14px] text-slate-500">
                Write your first help article to get started.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-slate-400">
              No articles match your search.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((article) => (
                <div
                  key={article.id}
                  className="flex items-center gap-4 rounded-2xl border border-slate-200/60 bg-white px-5 py-4"
                  style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-semibold text-slate-900">
                        {article.title}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[11px] font-medium',
                          article.isPublished
                            ? 'bg-green-100 text-green-700'
                            : 'bg-amber-100 text-amber-700',
                        )}
                      >
                        {article.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-2 text-[13px] text-slate-500">
                      <span className="truncate">{article.categoryTitle}</span>
                      <span className="text-slate-300">•</span>
                      <span className="flex items-center gap-1 text-slate-400">
                        <Eye size={13} />
                        {article.views}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(article)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(article)}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <ArticleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        article={editing}
        categories={categories}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete article"
        description={`Delete "${deleteTarget?.title}"? This can't be undone.`}
        confirmText="Delete"
        variant="destructive"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  )
}
