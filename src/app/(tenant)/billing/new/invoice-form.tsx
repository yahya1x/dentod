'use client'

import { useState, useTransition, useRef, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Plus, Trash2, Search, Check } from 'lucide-react'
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
import { createInvoice } from '../actions'
import type { ServiceOption } from '../actions'
import type { PatientRow } from '@/app/(tenant)/patients/actions'

interface LineItem {
  id: string
  serviceId: string | null
  description: string
  quantity: number
  unitPrice: number
}

interface InvoiceFormProps {
  patients: PatientRow[]
  services: ServiceOption[]
  invoiceNumber: string
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

let _itemSeq = 0
function newItem(): LineItem {
  return { id: `item-${Date.now()}-${++_itemSeq}`, serviceId: null, description: '', quantity: 1, unitPrice: 0 }
}

export function InvoiceForm({ patients, services, invoiceNumber }: InvoiceFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  // Patient search
  const initialPatientId = searchParams.get('patient') ?? ''
  const initialPatient = patients.find((p) => p.id === initialPatientId) ?? null
  const [patientQuery, setPatientQuery] = useState(initialPatient?.full_name ?? '')
  const [patientResults, setPatientResults] = useState<PatientRow[]>([])
  const [selectedPatient, setSelectedPatient] = useState<PatientRow | null>(initialPatient)
  const [showDropdown, setShowDropdown] = useState(false)
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handlePatientQuery = useCallback((q: string) => {
    setPatientQuery(q)
    setSelectedPatient(null)
    if (debounce.current) clearTimeout(debounce.current)
    if (!q.trim()) {
      setPatientResults([])
      setShowDropdown(false)
      return
    }
    debounce.current = setTimeout(() => {
      const lower = q.toLowerCase()
      const results = patients.filter(
        (p) =>
          p.full_name.toLowerCase().includes(lower) ||
          (p.email ?? '').toLowerCase().includes(lower) ||
          (p.phone ?? '').toLowerCase().includes(lower),
      )
      setPatientResults(results.slice(0, 8))
      setShowDropdown(true)
    }, 200)
  }, [patients])

  function selectPatient(p: PatientRow) {
    setSelectedPatient(p)
    setPatientQuery(p.full_name)
    setShowDropdown(false)
  }

  // Line items
  const [items, setItems] = useState<LineItem[]>([newItem()])

  function addItem() {
    setItems((prev) => [...prev, newItem()])
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  function updateItem(id: string, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, ...patch } : i))
  }

  function handleServiceSelect(itemId: string, serviceId: string) {
    const svc = services.find((s) => s.id === serviceId)
    if (!svc) return
    updateItem(itemId, {
      serviceId: svc.id,
      description: svc.name,
      unitPrice: svc.price,
    })
  }

  // Totals
  const [discount, setDiscount] = useState(0)
  const [tax, setTax] = useState(0)
  const [notes, setNotes] = useState('')

  const defaultDueDate = new Date()
  defaultDueDate.setDate(defaultDueDate.getDate() + 30)
  const [dueDate, setDueDate] = useState(defaultDueDate.toISOString().slice(0, 10))

  const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0)
  const total = subtotal - discount + tax

  function handleSubmit(status: 'draft' | 'sent') {
    if (!selectedPatient) {
      toast.error('Please select a patient')
      return
    }
    const validItems = items.filter((i) => i.description.trim() && i.quantity > 0)
    if (!validItems.length) {
      toast.error('Add at least one line item')
      return
    }

    startTransition(async () => {
      try {
        const id = await createInvoice({
          patientId: selectedPatient.id,
          appointmentId: null,
          items: validItems.map((i) => ({
            description: i.description,
            serviceId: i.serviceId,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          })),
          discount,
          tax,
          notes: notes.trim() || null,
          dueDate: dueDate || null,
          status,
        })
        toast.success(status === 'draft' ? 'Invoice saved as draft' : 'Invoice sent')
        router.push(`/billing/${id}`)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to create invoice')
      }
    })
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">New Invoice</h1>
          <p className="text-[14px] text-slate-400 mt-0.5 font-mono">{invoiceNumber}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => router.push('/billing')}>
          Cancel
        </Button>
      </div>

      <div className="space-y-6">
        {/* Patient */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-[13px] font-semibold text-slate-500 uppercase tracking-widest">Patient</h2>
          <div className="space-y-2">
            <Label className="text-[14px] font-semibold">Search Patient</Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <Input
                className="pl-8"
                placeholder="Name, email or phone..."
                value={patientQuery}
                onChange={(e) => handlePatientQuery(e.target.value)}
                onFocus={() => patientResults.length > 0 && setShowDropdown(true)}
                autoComplete="off"
              />
              {showDropdown && patientResults.length > 0 && (
                <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-md overflow-hidden">
                  {patientResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center gap-2 text-[13px]"
                      onMouseDown={() => selectPatient(p)}
                    >
                      <div>
                        <p className="font-medium text-slate-800">{p.full_name}</p>
                        <p className="text-slate-400">{p.email ?? p.phone ?? ''}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {selectedPatient && (
              <p className="text-[13px] text-emerald-600 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {selectedPatient.full_name} selected
              </p>
            )}
          </div>
        </div>

        {/* Line Items */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-slate-500 uppercase tracking-widest">Line Items</h2>
            <Button variant="outline" size="sm" onClick={addItem} type="button">
              <Plus className="w-3.5 h-3.5" />
              Add Item
            </Button>
          </div>

          <div className="space-y-3">
            {/* Header */}
            <div className="grid grid-cols-12 gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1">
              <div className="col-span-5">Description</div>
              <div className="col-span-2 text-center">Qty</div>
              <div className="col-span-3 text-center">Unit Price</div>
              <div className="col-span-2 text-right">Total</div>
            </div>

            {items.map((item) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-5 space-y-1">
                  <Select
                    value={item.serviceId ?? ''}
                    onValueChange={(v) => v && handleServiceSelect(item.id, v)}
                  >
                    <SelectTrigger className="h-8 text-[13px]">
                      <span className="flex-1 text-left text-muted-foreground text-[13px]">
                        {services.find((s) => s.id === item.serviceId)?.name ?? 'Pick service...'}
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      {services.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Description"
                    value={item.description}
                    onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    className="h-8 text-[13px]"
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateItem(item.id, { quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                    className="h-8 text-[13px] text-center"
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                    className="h-8 text-[13px] text-right"
                  />
                </div>
                <div className="col-span-2 flex items-center justify-end gap-1">
                  <span className="text-[13px] font-medium text-slate-700">
                    {fmt(item.quantity * item.unitPrice)}
                  </span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1 text-slate-300 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Totals + Meta */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-[13px] font-semibold text-slate-500 uppercase tracking-widest">Details</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[14px] font-semibold">Due Date</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[14px] font-semibold">
                Discount <span className="text-slate-400 font-normal">(USD)</span>
              </Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[14px] font-semibold">
                Tax <span className="text-slate-400 font-normal">(USD)</span>
              </Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={tax}
                onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[14px] font-semibold">Notes</Label>
            <Textarea
              placeholder="Additional notes, insurance info..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {/* Totals summary */}
          <div className="border-t border-slate-100 pt-4 space-y-2">
            <div className="flex justify-between text-[13px] text-slate-500">
              <span>Subtotal</span>
              <span>{fmt(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[13px] text-slate-500">
                <span>Discount</span>
                <span className="text-red-500">-{fmt(discount)}</span>
              </div>
            )}
            {tax > 0 && (
              <div className="flex justify-between text-[13px] text-slate-500">
                <span>Tax</span>
                <span>{fmt(tax)}</span>
              </div>
            )}
            <div className="flex justify-between text-[15px] font-bold text-slate-900 border-t border-slate-200 pt-2 mt-2">
              <span>Total</span>
              <span>{fmt(total)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pb-8">
          <Button
            variant="outline"
            onClick={() => handleSubmit('draft')}
            disabled={pending}
          >
            {pending ? 'Saving...' : 'Save as Draft'}
          </Button>
          <Button
            onClick={() => handleSubmit('sent')}
            disabled={pending}
          >
            {pending ? 'Saving...' : 'Save & Send'}
          </Button>
        </div>
      </div>
    </div>
  )
}
