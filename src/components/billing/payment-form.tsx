'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'

interface PaymentFormProps {
  balance: number
  onSave: (
    amount: number,
    method: string,
    reference: string | null,
    notes: string | null,
    paidAt: string,
  ) => Promise<void>
  onCancel: () => void
}

const METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'insurance', label: 'Insurance' },
]

export function PaymentForm({ balance, onSave, onCancel }: PaymentFormProps) {
  const [pending, startTransition] = useTransition()
  const [amount, setAmount] = useState(balance > 0 ? balance : 0)
  const [method, setMethod] = useState('cash')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10))

  function handleSave() {
    if (!amount || amount <= 0) {
      toast.error('Amount must be positive')
      return
    }
    if (!method) {
      toast.error('Select a payment method')
      return
    }

    startTransition(async () => {
      try {
        await onSave(amount, method, reference.trim() || null, notes.trim() || null, paidAt)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to record payment')
      }
    })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label className="text-[14px] font-semibold">
          Amount <span className="text-slate-400 font-normal">(Balance: {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(balance)})</span>
        </Label>
        <Input
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-[14px] font-semibold">Payment Method</Label>
        <Select value={method} onValueChange={(v) => v && setMethod(v)}>
          <SelectTrigger>
            <span className="flex-1 text-left">
              {METHODS.find((m) => m.value === method)?.label ?? 'Select method...'}
            </span>
          </SelectTrigger>
          <SelectContent>
            {METHODS.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-[14px] font-semibold">
          Date
        </Label>
        <Input
          type="date"
          value={paidAt}
          onChange={(e) => setPaidAt(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-[14px] font-semibold">
          Reference <span className="text-slate-400 font-normal">(optional)</span>
        </Label>
        <Input
          placeholder="Transaction ID, cheque #..."
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-[14px] font-semibold">
          Notes <span className="text-slate-400 font-normal">(optional)</span>
        </Label>
        <Textarea
          placeholder="Any notes about this payment..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button size="sm" onClick={handleSave} disabled={pending}>
          {pending ? 'Recording...' : 'Record Payment'}
        </Button>
      </div>
    </div>
  )
}
