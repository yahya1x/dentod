'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Plus, Pencil, UserCheck, UserX, Shield, Stethoscope, Phone, Receipt } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createStaff, updateStaff, toggleStaffActive } from '@/app/(tenant)/settings/staff-actions'
import type { StaffRow } from '@/app/(tenant)/settings/staff-actions'

interface StaffManagementProps {
  staff: StaffRow[]
  currentUserId: string
}

const ROLE_CONFIG: Record<string, { label: string; icon: typeof Shield; color: string }> = {
  clinic_admin: { label: 'Admin', icon: Shield, color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  doctor: { label: 'Doctor', icon: Stethoscope, color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  receptionist: { label: 'Receptionist', icon: Phone, color: 'bg-blue-100 text-blue-700 border-blue-200' },
  billing_staff: { label: 'Billing', icon: Receipt, color: 'bg-amber-100 text-amber-700 border-amber-200' },
}

function RoleBadge({ role }: { role: string }) {
  const cfg = ROLE_CONFIG[role] ?? { label: role, color: 'bg-slate-100 text-slate-500 border-slate-200' }
  return (
    <Badge className={`${cfg.color} hover:${cfg.color} text-[11px]`}>
      {cfg.label}
    </Badge>
  )
}

interface StaffFormData {
  name: string
  email: string
  password: string
  role: string
}

function StaffFormDialog({
  open,
  onOpenChange,
  editingStaff,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingStaff: StaffRow | null
  onSave: () => void
}) {
  const isEdit = !!editingStaff
  const [form, setForm] = useState<StaffFormData>({
    name: editingStaff?.name ?? '',
    email: editingStaff?.email ?? '',
    password: '',
    role: editingStaff?.role ?? 'doctor',
  })
  const [pending, startTransition] = useTransition()

  function handleOpenChange(val: boolean) {
    if (!val) {
      setForm({ name: '', email: '', password: '', role: 'doctor' })
    } else if (editingStaff) {
      setForm({ name: editingStaff.name, email: editingStaff.email, password: '', role: editingStaff.role })
    }
    onOpenChange(val)
  }

  function handleSubmit() {
    startTransition(async () => {
      try {
        if (isEdit) {
          await updateStaff(
            editingStaff!.id,
            form.name,
            form.email,
            form.role,
            form.password.trim() || null,
          )
          toast.success('Staff member updated')
        } else {
          await createStaff(form.name, form.email, form.password, form.role)
          toast.success('Staff member added')
        }
        handleOpenChange(false)
        onSave()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save')
      }
    })
  }

  const canSubmit = form.name.trim() && form.email.trim() && form.role &&
    (isEdit || form.password.length >= 6)

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Staff Member' : 'Add Staff Member'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label className="text-[13px] font-semibold">Name *</Label>
            <Input
              placeholder="Dr. John Doe"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[13px] font-semibold">Email *</Label>
            <Input
              type="email"
              placeholder="john@clinic.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[13px] font-semibold">
              Password {isEdit && <span className="text-slate-400 font-normal">(leave blank to keep current)</span>}
              {!isEdit && '*'}
            </Label>
            <Input
              type="password"
              placeholder={isEdit ? 'Enter new password...' : 'Min 6 characters'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[13px] font-semibold">Role *</Label>
            <Select value={form.role} onValueChange={(v) => v && setForm({ ...form, role: v })}>
              <SelectTrigger>
                <span className="text-[13px]">
                  {ROLE_CONFIG[form.role]?.label ?? form.role}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="doctor">Doctor</SelectItem>
                <SelectItem value="receptionist">Receptionist</SelectItem>
                <SelectItem value="billing_staff">Billing Staff</SelectItem>
                <SelectItem value="clinic_admin">Clinic Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => handleOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSubmit} disabled={pending || !canSubmit}>
              {pending ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Saving...
                </span>
              ) : isEdit ? 'Update' : 'Add Member'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function StaffManagement({ staff, currentUserId }: StaffManagementProps) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingStaff, setEditingStaff] = useState<StaffRow | null>(null)
  const [, startTransition] = useTransition()

  function handleAdd() {
    setEditingStaff(null)
    setDialogOpen(true)
  }

  function handleEdit(member: StaffRow) {
    setEditingStaff(member)
    setDialogOpen(true)
  }

  function handleToggleActive(member: StaffRow) {
    const action = member.is_active ? 'deactivate' : 'reactivate'
    if (!confirm(`Are you sure you want to ${action} ${member.name}?`)) return
    startTransition(async () => {
      try {
        await toggleStaffActive(member.id)
        toast.success(`${member.name} ${member.is_active ? 'deactivated' : 'reactivated'}`)
        router.refresh()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update')
      }
    })
  }

  const activeStaff = staff.filter((s) => s.is_active)
  const inactiveStaff = staff.filter((s) => !s.is_active)

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-5" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">Staff Members</h2>
            <p className="text-sm text-slate-400">
              {activeStaff.length} active · {inactiveStaff.length} inactive
            </p>
          </div>
          <Button size="sm" onClick={handleAdd}>
            <Plus className="w-3.5 h-3.5" />
            Add Member
          </Button>
        </div>

        {/* Active staff */}
        <div className="divide-y divide-slate-100">
          {activeStaff.map((member) => {
            const isSelf = member.id === currentUserId
            return (
              <div
                key={member.id}
                className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-[13px] font-semibold text-slate-500 shrink-0">
                  {member.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[13px] font-semibold text-slate-900 truncate">{member.name}</p>
                    <RoleBadge role={member.role} />
                    {isSelf && (
                      <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">You</span>
                    )}
                  </div>
                  <p className="text-[12px] text-slate-400 truncate">{member.email}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-slate-400 hover:text-slate-600"
                    onClick={() => handleEdit(member)}
                    title="Edit"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  {!isSelf && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-slate-400 hover:text-red-500"
                      onClick={() => handleToggleActive(member)}
                      title="Deactivate"
                    >
                      <UserX className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Inactive staff */}
        {inactiveStaff.length > 0 && (
          <div className="pt-4 border-t border-slate-200">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-3">Inactive</p>
            <div className="divide-y divide-slate-100">
              {inactiveStaff.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-4 py-3 opacity-60"
                >
                  <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-[13px] font-semibold text-slate-400 shrink-0">
                    {member.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[13px] font-medium text-slate-500 truncate">{member.name}</p>
                      <RoleBadge role={member.role} />
                    </div>
                    <p className="text-[12px] text-slate-400 truncate">{member.email}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-slate-400 hover:text-emerald-500"
                    onClick={() => handleToggleActive(member)}
                    title="Reactivate"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <StaffFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingStaff={editingStaff}
        onSave={() => router.refresh()}
      />
    </div>
  )
}
