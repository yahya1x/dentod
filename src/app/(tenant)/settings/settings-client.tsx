'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { ColorPicker } from '@/components/color-picker'
import { LogoUpload } from '@/components/logo-upload'
import { PostOpTemplates } from '@/components/settings/postop-templates'
import { StaffManagement } from '@/components/settings/staff-management'
import { updateGeneralSettings, updateSchedulingSettings, uploadLogo } from './actions'
import type { PostOpTemplateRow } from './postop-actions'
import type { StaffRow } from './staff-actions'

interface TenantRecord {
  id: string
  name: string
  logoUrl: string | null
  primaryColor: string
  secondaryColor: string
  defaultMode: string
  isMultiDoctor: boolean
  bookingFlow: string
  reminderHoursBefore: number
}

interface ServiceOption {
  id: string
  name: string
}

interface SettingsClientProps {
  tenant: TenantRecord
  modules: string[]
  services?: ServiceOption[]
  postOpTemplates?: PostOpTemplateRow[]
  staff?: StaffRow[]
  currentUserId?: string
}

export function SettingsClient({ tenant, modules, services = [], postOpTemplates = [], staff = [], currentUserId = '' }: SettingsClientProps) {
  const hasMultiDoctor = modules.includes('multi_doctor')
  const hasBookingPortal = modules.includes('booking_portal')
  const hasPostOp = modules.includes('post_op')

  // General tab state
  const [name, setName] = useState(tenant.name)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [primaryColor, setPrimaryColor] = useState(tenant.primaryColor)
  const [secondaryColor, setSecondaryColor] = useState(tenant.secondaryColor)
  const [defaultMode, setDefaultMode] = useState(tenant.defaultMode)

  // Scheduling tab state
  const [isMultiDoctor, setIsMultiDoctor] = useState(tenant.isMultiDoctor)
  const [bookingFlow, setBookingFlow] = useState(tenant.bookingFlow)
  const [reminderHours, setReminderHours] = useState(String(tenant.reminderHoursBefore))

  const [generalPending, startGeneralTransition] = useTransition()
  const [schedulingPending, startSchedulingTransition] = useTransition()

  function handleGeneralSave() {
    startGeneralTransition(async () => {
      try {
        // Upload logo first if changed
        if (logoFile) {
          const logoFormData = new FormData()
          logoFormData.set('logo', logoFile)
          await uploadLogo(logoFormData)
        }

        const formData = new FormData()
        formData.set('name', name)
        formData.set('primaryColor', primaryColor)
        formData.set('secondaryColor', secondaryColor)
        formData.set('defaultMode', defaultMode)
        await updateGeneralSettings(formData)
        toast.success('General settings saved')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save settings')
      }
    })
  }

  function handleSchedulingSave() {
    startSchedulingTransition(async () => {
      try {
        const formData = new FormData()
        formData.set('isMultiDoctor', String(isMultiDoctor))
        formData.set('bookingFlow', bookingFlow)
        formData.set('reminderHoursBefore', reminderHours)
        await updateSchedulingSettings(formData)
        toast.success('Scheduling settings saved')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save settings')
      }
    })
  }

  return (
    <Tabs defaultValue="general" className="space-y-6">
      <TabsList className="h-9 p-0.5 bg-muted rounded-lg">
        <TabsTrigger value="general" className="text-sm">General</TabsTrigger>
        <TabsTrigger value="staff" className="text-sm">Staff</TabsTrigger>
        <TabsTrigger value="scheduling" className="text-sm">Scheduling</TabsTrigger>
        {hasPostOp && (
          <TabsTrigger value="post-op" className="text-sm">Post-Op Templates</TabsTrigger>
        )}
      </TabsList>

      {/* General Tab */}
      <TabsContent value="general" className="mt-6">
        <div className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-6 max-w-2xl" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">Clinic Identity</h2>
            <p className="text-sm text-slate-400">Name, logo, and brand colors shown to patients</p>
          </div>

          <div className="space-y-4">
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="clinic-name" className="text-sm font-medium text-slate-700">Clinic name</Label>
              <Input
                id="clinic-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Dental Clinic"
                className="max-w-sm"
              />
            </div>

            {/* Logo */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-slate-700">Logo</Label>
              <LogoUpload
                value={logoFile}
                onChange={setLogoFile}
                currentUrl={tenant.logoUrl ?? undefined}
              />
              <p className="text-xs text-slate-400">Recommended: 512x512 PNG or SVG</p>
            </div>

            {/* Colors */}
            <div className="flex flex-wrap gap-6">
              <ColorPicker
                value={primaryColor}
                onChange={setPrimaryColor}
                label="Primary color"
              />
              <ColorPicker
                value={secondaryColor}
                onChange={setSecondaryColor}
                label="Secondary color"
              />
            </div>

            {/* Mode */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-slate-700">Default mode</Label>
              <Select value={defaultMode} onValueChange={(v) => v && setDefaultMode(v)}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <Button
              onClick={handleGeneralSave}
              disabled={generalPending}
              className="min-w-[100px]"
            >
              {generalPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Saving…
                </span>
              ) : 'Save changes'}
            </Button>
          </div>
        </div>
      </TabsContent>

      {/* Staff Tab */}
      <TabsContent value="staff" className="mt-6">
        <div className="max-w-2xl">
          <StaffManagement staff={staff} currentUserId={currentUserId} />
        </div>
      </TabsContent>

      {/* Scheduling Tab */}
      <TabsContent value="scheduling" className="mt-6">
        <div className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-6 max-w-2xl" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">Scheduling</h2>
            <p className="text-sm text-slate-400">Booking flow and appointment settings</p>
          </div>

          <div className="space-y-6">
            {/* Multi-doctor toggle */}
            {hasMultiDoctor && (
              <div className="flex items-center justify-between gap-4 py-1">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium text-slate-700">Multi-doctor mode</Label>
                  <p className="text-xs text-slate-400">Allow patients to choose a specific doctor when booking</p>
                </div>
                <Switch
                  checked={isMultiDoctor}
                  onCheckedChange={setIsMultiDoctor}
                />
              </div>
            )}

            {/* Booking flow */}
            {hasBookingPortal && (
              <div className="space-y-2">
                <Label className="text-sm font-medium text-slate-700">Booking flow</Label>
                <RadioGroup value={bookingFlow} onValueChange={setBookingFlow} className="space-y-2">
                  <label className="flex items-start gap-3 cursor-pointer rounded-lg border border-slate-200 p-3 hover:bg-slate-50 transition-colors">
                    <RadioGroupItem value="doctor_first" id="flow-doctor" className="mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-slate-700">Doctor first</p>
                      <p className="text-xs text-slate-400">Patient selects doctor, then time slot</p>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer rounded-lg border border-slate-200 p-3 hover:bg-slate-50 transition-colors">
                    <RadioGroupItem value="single_page" id="flow-single" className="mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-slate-700">Single page</p>
                      <p className="text-xs text-slate-400">All booking options shown on one page</p>
                    </div>
                  </label>
                </RadioGroup>
              </div>
            )}

            {/* Reminder hours */}
            <div className="space-y-1.5">
              <Label htmlFor="reminder-hours" className="text-sm font-medium text-slate-700">Reminder hours before appointment</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="reminder-hours"
                  type="number"
                  min={1}
                  max={168}
                  value={reminderHours}
                  onChange={(e) => setReminderHours(e.target.value)}
                  className="w-24"
                />
                <span className="text-sm text-slate-500">hours</span>
              </div>
              <p className="text-xs text-slate-400">How far in advance to send appointment reminders</p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <Button
              onClick={handleSchedulingSave}
              disabled={schedulingPending}
              className="min-w-[100px]"
            >
              {schedulingPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Saving…
                </span>
              ) : 'Save changes'}
            </Button>
          </div>
        </div>
      </TabsContent>
      {/* Post-Op Templates Tab */}
      {hasPostOp && (
        <TabsContent value="post-op" className="mt-6">
          <div className="max-w-2xl">
            <PostOpTemplates templates={postOpTemplates} services={services} />
          </div>
        </TabsContent>
      )}
    </Tabs>
  )
}
