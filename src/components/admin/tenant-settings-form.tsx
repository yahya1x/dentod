'use client'

import { useState } from 'react'
import { Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ColorPicker } from '@/components/color-picker'
import { LogoUpload } from '@/components/logo-upload'
import { updateTenant } from '@/app/admin/tenants/actions'

interface Package {
  id: string
  name: string
}

interface TenantForSettings {
  id: string
  name: string
  subdomain: string
  packageId: string
  primaryColor: string
  secondaryColor: string
  defaultMode: string
  isMultiDoctor: boolean
  bookingFlow: string
  reminderHoursBefore: number
  logoUrl: string | null
}

interface TenantSettingsFormProps {
  tenant: TenantForSettings
  packages: Package[]
}

export function TenantSettingsForm({ tenant, packages }: TenantSettingsFormProps) {
  const [name, setName] = useState(tenant.name)
  const [packageId, setPackageId] = useState(tenant.packageId)
  const [primaryColor, setPrimaryColor] = useState(tenant.primaryColor)
  const [secondaryColor, setSecondaryColor] = useState(tenant.secondaryColor)
  const [defaultMode, setDefaultMode] = useState(tenant.defaultMode)
  const [isMultiDoctor, setIsMultiDoctor] = useState(tenant.isMultiDoctor)
  const [bookingFlow, setBookingFlow] = useState(tenant.bookingFlow)
  const [reminderHours, setReminderHours] = useState(tenant.reminderHoursBefore)
  const [logo, setLogo] = useState<File | null>(null)
  const [removeLogo, setRemoveLogo] = useState(false)
  const [saving, setSaving] = useState(false)

  function handleLogoChange(file: File | null) {
    setLogo(file)
    if (file === null && tenant.logoUrl) {
      setRemoveLogo(true)
    } else {
      setRemoveLogo(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const fd = new FormData()
    fd.set('name', name)
    fd.set('packageId', packageId)
    fd.set('primaryColor', primaryColor)
    fd.set('secondaryColor', secondaryColor)
    fd.set('defaultMode', defaultMode)
    fd.set('isMultiDoctor', String(isMultiDoctor))
    fd.set('bookingFlow', bookingFlow)
    fd.set('reminderHoursBefore', String(reminderHours))
    if (logo) fd.set('logo', logo)
    if (removeLogo) fd.set('removeLogo', 'true')

    const result = await updateTenant(tenant.id, fd)
    setSaving(false)

    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Changes saved successfully')
    }
  }

  const logoCurrentUrl = removeLogo ? undefined : (tenant.logoUrl ?? undefined)

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Clinic Name */}
      <div className="space-y-1.5">
        <Label htmlFor="name" className="text-sm font-medium">
          Clinic Name
        </Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter clinic name"
          required
        />
      </div>

      {/* Subdomain (readonly) */}
      <div className="space-y-1.5">
        <Label htmlFor="subdomain" className="text-sm font-medium">
          Subdomain
        </Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          <Input
            id="subdomain"
            value={`${tenant.subdomain}.dentod.com`}
            readOnly
            disabled
            className="pl-8 font-mono text-sm bg-muted/40"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Subdomain cannot be changed after provisioning.
        </p>
      </div>

      {/* Package */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Package</Label>
        <Select value={packageId} onValueChange={(v) => { if (v) setPackageId(v) }}>
          <SelectTrigger className="w-full h-9">
            <SelectValue placeholder="Select package" />
          </SelectTrigger>
          <SelectContent>
            {packages.map((pkg) => (
              <SelectItem key={pkg.id} value={pkg.id}>
                {pkg.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Colors */}
      <div className="grid grid-cols-2 gap-4">
        <ColorPicker
          label="Primary Color"
          value={primaryColor}
          onChange={setPrimaryColor}
        />
        <ColorPicker
          label="Secondary Color"
          value={secondaryColor}
          onChange={setSecondaryColor}
        />
      </div>

      {/* Default Mode */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Default Mode</Label>
        <RadioGroup
          value={defaultMode}
          onValueChange={setDefaultMode}
          className="flex gap-6"
        >
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <RadioGroupItem value="light" />
            Light
          </label>
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <RadioGroupItem value="dark" />
            Dark
          </label>
        </RadioGroup>
      </div>

      {/* Multi-Doctor */}
      <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
        <div className="space-y-0.5">
          <p className="text-sm font-medium">Multi-Doctor Mode</p>
          <p className="text-xs text-muted-foreground">
            Allow multiple doctors within this clinic
          </p>
        </div>
        <Switch
          checked={isMultiDoctor}
          onCheckedChange={setIsMultiDoctor}
        />
      </div>

      {/* Booking Flow */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Booking Flow</Label>
        <RadioGroup
          value={bookingFlow}
          onValueChange={setBookingFlow}
          className="flex gap-6"
        >
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <RadioGroupItem value="doctor_first" />
            Doctor First
          </label>
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <RadioGroupItem value="single_page" />
            Single Page
          </label>
        </RadioGroup>
      </div>

      {/* Reminder Hours */}
      <div className="space-y-1.5">
        <Label htmlFor="reminderHours" className="text-sm font-medium">
          Reminder Hours Before Appointment
        </Label>
        <Input
          id="reminderHours"
          type="number"
          min={1}
          max={168}
          value={reminderHours}
          onChange={(e) => setReminderHours(parseInt(e.target.value, 10) || 48)}
          className="w-32"
        />
        <p className="text-xs text-muted-foreground">Between 1 and 168 hours (7 days)</p>
      </div>

      {/* Logo */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Clinic Logo</Label>
        <LogoUpload
          value={logo}
          onChange={handleLogoChange}
          currentUrl={logoCurrentUrl}
        />
      </div>

      {/* Submit */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 h-9 rounded-lg px-4 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {saving && (
            <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
          )}
          Save Changes
        </button>
      </div>
    </form>
  )
}
