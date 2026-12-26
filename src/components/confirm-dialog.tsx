'use client'

import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  variant?: 'default' | 'destructive'
  loading?: boolean
  requireConfirmation?: string
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  variant = 'default',
  loading = false,
  requireConfirmation,
}: ConfirmDialogProps) {
  const [confirmInput, setConfirmInput] = useState('')

  const isConfirmEnabled = !requireConfirmation || confirmInput === requireConfirmation
  const isDisabled = loading || !isConfirmEnabled

  function handleOpenChange(val: boolean) {
    if (!loading) {
      setConfirmInput('')
      onOpenChange(val)
    }
  }

  function handleConfirm(e: React.MouseEvent) {
    e.preventDefault()
    if (!isDisabled) {
      onConfirm()
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          )}
        </AlertDialogHeader>

        {requireConfirmation && (
          <div className="space-y-1.5 px-0">
            <Label className="text-sm text-muted-foreground">
              Type{' '}
              <span className="font-mono font-semibold text-foreground">
                {requireConfirmation}
              </span>{' '}
              to confirm
            </Label>
            <Input
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
              placeholder={requireConfirmation}
              className="text-sm"
              disabled={loading}
              autoComplete="off"
            />
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>{cancelText}</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isDisabled}
            className={cn(
              'transition-opacity',
              variant === 'destructive' &&
                'bg-destructive text-destructive-foreground hover:bg-destructive/90 focus:ring-destructive',
              isDisabled && 'opacity-50 cursor-not-allowed'
            )}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                {confirmText}
              </span>
            ) : (
              confirmText
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
