'use client'

import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface ColorPickerProps {
  value: string
  onChange: (value: string) => void
  label?: string
  className?: string
}

function isValidHex(hex: string): boolean {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex)
}

export function ColorPicker({ value, onChange, label, className }: ColorPickerProps) {
  const [inputValue, setInputValue] = useState(value)
  const [error, setError] = useState(false)

  useEffect(() => {
    setInputValue(value)
  }, [value])

  function handleChange(raw: string) {
    const val = raw.startsWith('#') ? raw : `#${raw}`
    setInputValue(val)

    if (isValidHex(val)) {
      setError(false)
      onChange(val)
    } else {
      setError(true)
    }
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <Label className="text-sm font-medium">{label}</Label>
      )}
      <div className="flex items-center gap-2">
        {/* Color swatch */}
        <div
          className="flex-shrink-0 w-6 h-6 rounded border border-border cursor-pointer relative overflow-hidden"
          style={{ backgroundColor: isValidHex(inputValue) ? inputValue : '#ffffff' }}
        >
          <input
            type="color"
            value={isValidHex(inputValue) ? inputValue : '#000000'}
            onChange={(e) => handleChange(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            aria-label="Color swatch picker"
          />
        </div>
        {/* Hex input */}
        <Input
          value={inputValue}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="#000000"
          maxLength={7}
          className={cn(
            'font-mono text-sm h-8 w-28',
            error && 'border-destructive focus-visible:ring-destructive'
          )}
          aria-label="Hex color value"
        />
      </div>
      {error && (
        <p className="text-xs text-destructive">Invalid hex color</p>
      )}
    </div>
  )
}
