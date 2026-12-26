'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RichTextEditor } from '@/components/help/rich-text-editor'
import { createArticle, updateArticle } from '../actions'

export interface CategoryOption {
  id: string
  title: string
}

export interface ArticleRow {
  id: string
  title: string
  slug: string
  description: string
  content: string
  categoryId: string
  categoryTitle: string
  order: number
  isPublished: boolean
  views: number
  tags: string[]
}

interface ArticleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  article?: ArticleRow
  categories: CategoryOption[]
}

const emptyForm = {
  title: '',
  content: '',
  categoryId: '',
  tags: '',
  order: '0',
  isPublished: false,
}

export function ArticleDialog({
  open,
  onOpenChange,
  article,
  categories,
}: ArticleDialogProps) {
  const isEditing = !!article
  const router = useRouter()
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setForm(
      article
        ? {
            title: article.title,
            content: article.content,
            categoryId: article.categoryId,
            tags: article.tags.join(', '),
            order: String(article.order),
            isPublished: article.isPublished,
          }
        : { ...emptyForm, categoryId: categories[0]?.id ?? '' },
    )
  }, [open, article, categories])

  function set<K extends keyof typeof emptyForm>(
    key: K,
    value: (typeof emptyForm)[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const fd = new FormData()
    fd.set('title', form.title)
    fd.set('content', form.content)
    fd.set('categoryId', form.categoryId)
    fd.set('tags', form.tags)
    fd.set('order', form.order)
    fd.set('isPublished', String(form.isPublished))

    const result = isEditing
      ? await updateArticle(article.id, fd)
      : await createArticle(fd)

    setLoading(false)
    if ('error' in result) {
      setError(result.error)
      return
    }
    toast.success(isEditing ? 'Article updated' : 'Article created')
    onOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Article' : 'Add Article'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="art-title">Title</Label>
            <Input
              id="art-title"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="e.g. How to book an appointment"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="art-category">Category</Label>
              <Select
                value={form.categoryId}
                onValueChange={(v) => set('categoryId', v ?? '')}
              >
                <SelectTrigger id="art-category">
                  <SelectValue placeholder="Select category">
                    {(value) =>
                      categories.find((c) => c.id === value)?.title ??
                      'Select category'
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="art-order">Sort order</Label>
              <Input
                id="art-order"
                type="number"
                value={form.order}
                onChange={(e) => set('order', e.target.value)}
                min={0}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Description</Label>
            <RichTextEditor
              key={open ? (article?.id ?? 'new') : 'closed'}
              defaultValue={article?.content ?? ''}
              onChange={(html) => set('content', html)}
              placeholder="Write the article — format text, add lists, images, and videos…"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="art-tags">Tags</Label>
            <Input
              id="art-tags"
              value={form.tags}
              onChange={(e) => set('tags', e.target.value)}
              placeholder="Comma-separated, e.g. booking, calendar"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
            <div>
              <Label htmlFor="art-published" className="cursor-pointer">
                Published
              </Label>
              <p className="text-[12px] text-slate-400">
                Drafts are hidden from the public help center.
              </p>
            </div>
            <Switch
              id="art-published"
              checked={form.isPublished}
              onCheckedChange={(v) => set('isPublished', v)}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading
                ? isEditing
                  ? 'Saving…'
                  : 'Creating…'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Article'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
