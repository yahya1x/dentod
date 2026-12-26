'use client'

import { useRef, useState, useCallback } from 'react'
import { X, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LogoUploadProps {
  value: File | string | null
  onChange: (file: File | null) => void
  currentUrl?: string
  className?: string
}

export function LogoUpload({ value, onChange, currentUrl, className }: LogoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const previewUrl =
    value instanceof File
      ? URL.createObjectURL(value)
      : typeof value === 'string'
        ? value
        : currentUrl ?? null

  const handleFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      onChange(file)
    }
  }

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [])

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => setIsDragging(false)

  const handleClick = () => inputRef.current?.click()

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    e.target.value = ''
  }

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange(null)
  }

  return (
    <div className={cn('relative', className)}>
      <div
        onClick={previewUrl ? undefined : handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          'relative flex items-center justify-center w-40 h-40 rounded-xl border-2 border-dashed transition-all duration-200 overflow-hidden',
          !previewUrl && 'cursor-pointer',
          isDragging
            ? 'border-primary bg-primary/5 scale-[1.02]'
            : previewUrl
              ? 'border-border'
              : 'border-border hover:border-primary hover:bg-muted/50'
        )}
        role={!previewUrl ? 'button' : undefined}
        tabIndex={!previewUrl ? 0 : undefined}
        onKeyDown={(e) => {
          if (!previewUrl && (e.key === 'Enter' || e.key === ' ')) handleClick()
        }}
        aria-label="Upload logo"
      >
        {previewUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Logo preview"
              className="w-full h-full object-contain p-2"
            />
            {/* Remove button */}
            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-1.5 right-1.5 flex items-center justify-center w-6 h-6 rounded-full bg-destructive text-destructive-foreground shadow-sm hover:opacity-90 transition-opacity"
              aria-label="Remove logo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground px-4 text-center">
            <Upload className="w-8 h-8" />
            <p className="text-xs leading-tight">
              Drop image here or click to upload
            </p>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        className="sr-only"
        tabIndex={-1}
      />
    </div>
  )
}
