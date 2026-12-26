'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { PageHeader } from '@/components/page-header'
import { StepIndicator } from '@/components/step-indicator'
import { ColorPicker } from '@/components/color-picker'
import { LogoUpload } from '@/components/logo-upload'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { checkSubdomainAvailable, provisionTenant } from '@/app/admin/tenants/actions'

interface PackageOption {
  id: string
  name: string
  moduleCount: number
  moduleNames: string[]
}

interface TenantWizardProps {
  packages: PackageOption[]
  rootDomain?: string
}

const STEPS = [
  { label: 'Basics' },
  { label: 'Package' },
  { label: 'Branding' },
]

export function TenantWizard({ packages, rootDomain: propDomain }: TenantWizardProps) {
  const [step, setStep] = useState(0)

  // Derive root domain: prop > env var > current hostname (strip port + first segment)
  const [rootDomain] = useState(() => {
    if (propDomain) return propDomain
    if (typeof window !== 'undefined') {
      const host = window.location.hostname
      const parts = host.split('.')
      // If we have subdomain.domain.tld, drop the subdomain
      if (parts.length > 2) return parts.slice(1).join('.')
      // If we have domain.tld or localhost, return as-is
      return host
    }
    return process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? 'localhost'
  })

  // Step 1: Basics
  const [clinicName, setClinicName] = useState('')
  const [subdomain, setSubdomain] = useState('')
  const [subdomainStatus, setSubdomainStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle')
  const [subdomainError, setSubdomainError] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Step 2: Package
  const [selectedPackageId, setSelectedPackageId] = useState(() => {
    // Pre-select the first package if available
    return packages.length > 0 ? packages[0].id : ''
  })

  // Step 3: Branding
  const [logo, setLogo] = useState<File | null>(null)
  const [primaryColor, setPrimaryColor] = useState('#6366f1')
  const [secondaryColor, setSecondaryColor] = useState('#10b981')
  const [defaultMode, setDefaultMode] = useState<'light' | 'dark'>('light')

  // Submission
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [tenantId, setTenantId] = useState('')

  // Debounced subdomain check
  const checkSubdomain = useCallback(async (value: string) => {
    const trimmed = value.trim().toLowerCase()
    if (trimmed.length < 3) {
      setSubdomainStatus('idle')
      setSubdomainError(trimmed.length > 0 ? 'Must be at least 3 characters' : '')
      return
    }

    setSubdomainStatus('checking')
    setSubdomainError('')

    const result = await checkSubdomainAvailable(trimmed)
    if (result.available) {
      setSubdomainStatus('available')
      setSubdomainError('')
    } else {
      setSubdomainStatus('taken')
      setSubdomainError(result.error ?? 'Not available')
    }
  }, [])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!subdomain.trim()) {
      setSubdomainStatus('idle')
      setSubdomainError('')
      return
    }

    debounceRef.current = setTimeout(() => {
      checkSubdomain(subdomain)
    }, 500)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [subdomain, checkSubdomain])

  // Validation
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)
  const isStep1Valid =
    clinicName.trim().length > 0 &&
    subdomain.trim().length >= 3 &&
    subdomainStatus === 'available' &&
    isEmailValid &&
    adminPassword.length >= 8

  const isStep2Valid = selectedPackageId.length > 0

  function handleNext() {
    if (step < 2) setStep(step + 1)
  }

  function handleBack() {
    if (step > 0) setStep(step - 1)
  }

  async function handleCreate() {
    setSubmitting(true)

    const formData = new FormData()
    formData.set('name', clinicName.trim())
    formData.set('subdomain', subdomain.trim().toLowerCase())
    formData.set('adminEmail', adminEmail.trim())
    formData.set('adminPassword', adminPassword)
    formData.set('packageId', selectedPackageId)
    formData.set('primaryColor', primaryColor)
    formData.set('secondaryColor', secondaryColor)
    formData.set('defaultMode', defaultMode)
    if (logo) {
      formData.set('logo', logo)
    }

    try {
      const result = await provisionTenant(formData)
      if ('error' in result) {
        toast.error(result.error)
      } else {
        setTenantId(result.tenantId)
        setSuccess(true)
      }
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // Success state
  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-6 text-center">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-foreground">Clinic created!</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Login URL:{' '}
            <span className="font-mono text-foreground">
              {subdomain.trim().toLowerCase()}.{rootDomain}

            </span>
          </p>
        </div>
        <Link
          href="/admin/tenants"
          className="inline-flex items-center justify-center h-8 gap-1.5 px-4 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/80 transition-colors"
        >
          Go to Tenants
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="New Tenant"
        description="Set up a new dental clinic"
      />

      <div className="max-w-xl mx-auto w-full">
        <StepIndicator steps={STEPS} currentStep={step} className="mb-8" />
      </div>

      <div className="max-w-2xl mx-auto w-full">
        {/* Step 1: Basics */}
        {step === 0 && (
          <div className="bg-background border border-border rounded-lg p-6 flex flex-col gap-5">
            <h2 className="text-sm font-semibold text-foreground">Clinic Details</h2>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="clinic-name">Clinic Name</Label>
              <Input
                id="clinic-name"
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder="e.g. Bright Smile Dental"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="subdomain">Subdomain</Label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Input
                    id="subdomain"
                    value={subdomain}
                    onChange={(e) => {
                      const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')
                      setSubdomain(val)
                    }}
                    placeholder="brightsmile"
                    className={cn(
                      subdomainStatus === 'available' && 'border-emerald-500 focus-visible:ring-emerald-500',
                      subdomainStatus === 'taken' && 'border-destructive focus-visible:ring-destructive'
                    )}
                  />
                  {subdomainStatus === 'checking' && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <span className="w-4 h-4 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin inline-block" />
                    </div>
                  )}
                  {subdomainStatus === 'available' && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  )}
                </div>
                <span className="text-sm text-muted-foreground whitespace-nowrap">.{rootDomain}</span>
              </div>
              {subdomain.trim() && (
                <p className={cn(
                  'text-xs',
                  subdomainStatus === 'available' ? 'text-emerald-600' : 'text-destructive'
                )}>
                  {subdomainStatus === 'available'
                    ? `${subdomain.trim().toLowerCase()}.${rootDomain} is available`
                    : subdomainError}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="admin-email">Admin Email</Label>
              <Input
                id="admin-email"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@clinic.com"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="admin-password">Admin Password</Label>
              <div className="relative">
                <Input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {adminPassword.length > 0 && adminPassword.length < 8 && (
                <p className="text-xs text-destructive">Must be at least 8 characters</p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={handleNext} disabled={!isStep1Valid}>
                Next
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Package */}
        {step === 1 && (
          <div className="bg-background border border-border rounded-lg p-6 flex flex-col gap-5">
            <h2 className="text-sm font-semibold text-foreground">Select Package</h2>

            {packages.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No packages available. Create a package first.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {packages.map((pkg) => {
                  const isSelected = selectedPackageId === pkg.id
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPackageId(pkg.id)}
                      className={cn(
                        'relative flex flex-col gap-2 p-4 rounded-lg border-2 text-left transition-all',
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20'
                          : 'border-border hover:border-muted-foreground/30'
                      )}
                    >
                      {/* Radio indicator */}
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'flex-shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center',
                            isSelected ? 'border-indigo-500' : 'border-muted-foreground/40'
                          )}
                        >
                          {isSelected && (
                            <div className="w-2 h-2 rounded-full bg-indigo-500" />
                          )}
                        </div>
                        <span className="text-sm font-semibold text-foreground">{pkg.name}</span>
                      </div>

                      <div className="pl-7">
                        <p className="text-xs text-muted-foreground">
                          {pkg.moduleCount} module{pkg.moduleCount === 1 ? '' : 's'}
                        </p>
                        {pkg.moduleNames.length > 0 && (
                          <ul className="mt-1.5 flex flex-wrap gap-1">
                            {pkg.moduleNames.map((name) => (
                              <li
                                key={name}
                                className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
                              >
                                {name}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={handleBack}>
                Back
              </Button>
              <Button onClick={handleNext} disabled={!isStep2Valid}>
                Next
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Branding */}
        {step === 2 && (
          <div className="bg-background border border-border rounded-lg p-6 flex flex-col gap-5">
            <h2 className="text-sm font-semibold text-foreground">Branding</h2>

            <div className="flex flex-col gap-1.5">
              <Label>Logo</Label>
              <LogoUpload value={logo} onChange={setLogo} />
            </div>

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

            <div className="flex flex-col gap-1.5">
              <Label>Default Mode</Label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setDefaultMode('light')}
                  className={cn(
                    'flex-1 py-2 px-4 rounded-lg border-2 text-sm font-medium transition-all',
                    defaultMode === 'light'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400'
                      : 'border-border text-muted-foreground hover:border-muted-foreground/30'
                  )}
                >
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => setDefaultMode('dark')}
                  className={cn(
                    'flex-1 py-2 px-4 rounded-lg border-2 text-sm font-medium transition-all',
                    defaultMode === 'dark'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400'
                      : 'border-border text-muted-foreground hover:border-muted-foreground/30'
                  )}
                >
                  Dark
                </button>
              </div>
            </div>

            {/* Live Preview Card */}
            <div className="flex flex-col gap-1.5">
              <Label>Preview</Label>
              <div
                className={cn(
                  'rounded-lg border border-border p-4 transition-colors',
                  defaultMode === 'dark' ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'
                )}
              >
                <div className="flex items-center gap-3 mb-3">
                  {logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={URL.createObjectURL(logo)}
                      alt="Logo preview"
                      className="w-8 h-8 rounded object-contain"
                    />
                  ) : (
                    <div
                      className="w-8 h-8 rounded flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: primaryColor }}
                    >
                      {getInitials(clinicName || 'DC')}
                    </div>
                  )}
                  <span className="text-sm font-semibold">
                    {clinicName || 'Dental Clinic'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <div
                    className="h-2 rounded-full flex-[3]"
                    style={{ backgroundColor: primaryColor }}
                  />
                  <div
                    className="h-2 rounded-full flex-[2]"
                    style={{ backgroundColor: secondaryColor }}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={handleBack} disabled={submitting}>
                Back
              </Button>
              <Button onClick={handleCreate} disabled={submitting}>
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Creating...
                  </span>
                ) : (
                  'Create Tenant'
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}
