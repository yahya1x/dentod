'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Link2,
  List,
  ListOrdered,
  Heading2,
  ImagePlus,
  Video,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import { ProseStyles } from '@/components/help/prose-styles'

// The editor is "empty" only when it has no text AND no block/media content,
// so the placeholder hides as soon as a list, image, or video is added.
function computeEmpty(el: HTMLElement | null): boolean {
  if (!el) return true
  if (el.textContent && el.textContent.trim() !== '') return false
  return !el.querySelector(
    'img,video,iframe,ul,ol,li,blockquote,h1,h2,h3,table,pre,hr',
  )
}

interface RichTextEditorProps {
  /** Initial HTML (uncontrolled — remount with a `key` to reset). */
  defaultValue?: string
  onChange: (html: string) => void
  placeholder?: string
  uploadUrl?: string
}

type Cmd =
  | { kind: 'cmd'; command: string; value?: string; icon: typeof Bold; label: string }
  | { kind: 'sep' }

const TOOLBAR: Cmd[] = [
  { kind: 'cmd', command: 'formatBlock', value: 'h2', icon: Heading2, label: 'Heading' },
  { kind: 'sep' },
  { kind: 'cmd', command: 'bold', icon: Bold, label: 'Bold' },
  { kind: 'cmd', command: 'italic', icon: Italic, label: 'Italic' },
  { kind: 'cmd', command: 'underline', icon: Underline, label: 'Underline' },
  { kind: 'cmd', command: 'strikeThrough', icon: Strikethrough, label: 'Strikethrough' },
  { kind: 'sep' },
  { kind: 'cmd', command: 'insertUnorderedList', icon: List, label: 'Bullet list' },
  { kind: 'cmd', command: 'insertOrderedList', icon: ListOrdered, label: 'Numbered list' },
]

export function RichTextEditor({
  defaultValue = '',
  onChange,
  placeholder = 'Write your article…',
  uploadUrl = '/admin/api/help-media',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const savedRange = useRef<Range | null>(null)
  const [uploading, setUploading] = useState(false)
  const [isEmpty, setIsEmpty] = useState(true)

  // Seed initial HTML once on mount.
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = defaultValue
      setIsEmpty(computeEmpty(editorRef.current))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function emitChange() {
    const html = editorRef.current?.innerHTML ?? ''
    setIsEmpty(computeEmpty(editorRef.current))
    onChange(html)
  }

  function saveSelection() {
    const sel = window.getSelection()
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRange.current = sel.getRangeAt(0).cloneRange()
    }
  }

  function restoreSelection() {
    editorRef.current?.focus()
    const sel = window.getSelection()
    if (savedRange.current && sel) {
      sel.removeAllRanges()
      sel.addRange(savedRange.current)
    }
  }

  function exec(command: string, value?: string) {
    editorRef.current?.focus()
    if (savedRange.current) restoreSelection()
    document.execCommand(command, false, value)
    emitChange()
  }

  function insertHtml(html: string) {
    restoreSelection()
    document.execCommand('insertHTML', false, html)
    emitChange()
  }

  function addLink() {
    saveSelection()
    const url = window.prompt('Link URL')
    if (!url) return
    exec('createLink', url)
  }

  async function uploadFile(file: File): Promise<{ url: string; kind: string } | null> {
    const fd = new FormData()
    fd.set('file', file)
    const res = await fetch(uploadUrl, { method: 'POST', body: fd })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      toast.error(json.error || 'Upload failed')
      return null
    }
    return json
  }

  async function handleMedia(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'image' | 'video',
  ) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setUploading(true)
    const result = await uploadFile(file)
    setUploading(false)
    if (!result) return

    if (kind === 'image') {
      insertHtml(
        `<img src="${result.url}" alt="" />`,
      )
    } else {
      insertHtml(
        `<video src="${result.url}" controls style="max-width:100%;border-radius:0.5rem"></video><p><br/></p>`,
      )
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
      <ProseStyles />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-100 bg-slate-50/80 px-1.5 py-1">
        {TOOLBAR.map((item, i) =>
          item.kind === 'sep' ? (
            <span key={`s${i}`} className="mx-1 h-5 w-px bg-slate-200" />
          ) : (
            <ToolbarButton
              key={item.command + (item.value ?? '')}
              label={item.label}
              icon={item.icon}
              onClick={() => exec(item.command, item.value)}
            />
          ),
        )}
        <span className="mx-1 h-5 w-px bg-slate-200" />
        <ToolbarButton label="Link" icon={Link2} onClick={addLink} />
        <ToolbarButton
          label="Insert image"
          icon={ImagePlus}
          onClick={() => {
            saveSelection()
            imageInputRef.current?.click()
          }}
        />
        <ToolbarButton
          label="Insert video"
          icon={Video}
          onClick={() => {
            saveSelection()
            videoInputRef.current?.click()
          }}
        />
        {uploading && (
          <span className="ml-auto flex items-center gap-1.5 pr-2 text-[12px] text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Uploading…
          </span>
        )}
      </div>

      {/* Editable area */}
      <div className="relative">
        {isEmpty && (
          <span className="pointer-events-none absolute left-3.5 top-3 text-[14px] text-slate-400">
            {placeholder}
          </span>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={saveSelection}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          className="prose-content min-h-[220px] max-h-[420px] overflow-y-auto bg-white px-3.5 py-3 text-[14px] text-slate-700 outline-none"
        />
      </div>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => handleMedia(e, 'image')}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        className="sr-only"
        onChange={(e) => handleMedia(e, 'video')}
      />
    </div>
  )
}

function ToolbarButton({
  label,
  icon: Icon,
  onClick,
}: {
  label: string
  icon: typeof Bold
  onClick: () => void
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      // Keep the editor selection — prevent the button from stealing focus.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-800"
    >
      <Icon size={15} strokeWidth={1.9} />
    </button>
  )
}
