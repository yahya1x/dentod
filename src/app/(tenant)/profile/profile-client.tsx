'use client'

import { useState, useTransition, useRef } from 'react'
import Image from 'next/image'
import { Camera, User, Lock, Stethoscope, CheckCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useTenant } from '@/components/tenant/tenant-context'
import { updateProfile, changePassword, type ProfileData } from './actions'

function getInitials(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')
}

export function ProfileClient({ profile: initial }: { profile: ProfileData }) {
  const { primaryColor } = useTenant()
  const [profile, setProfile] = useState(initial)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Profile form state
  const [name, setName]                     = useState(initial.name)
  const [specialization, setSpecialization] = useState(initial.specialization ?? '')
  const [qualification, setQualification]   = useState(initial.qualification ?? '')
  const [experienceYears, setExperienceYears] = useState(String(initial.experience_years ?? ''))
  const [bio, setBio]                       = useState(initial.bio ?? '')
  const [languages, setLanguages]           = useState(initial.languages ?? '')
  const [profilePending, startProfileTransition] = useTransition()

  // Password form state
  const [currentPassword, setCurrentPassword]   = useState('')
  const [newPassword, setNewPassword]           = useState('')
  const [confirmPassword, setConfirmPassword]   = useState('')
  const [passwordPending, startPasswordTransition] = useTransition()

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setAvatarPreview(URL.createObjectURL(file))
    setUploadingAvatar(true)

    const fd = new FormData()
    fd.append('file', file)

    try {
      const res = await fetch('/api/upload/avatar', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Upload failed')
      setProfile(p => ({ ...p, avatar_url: json.url }))
      toast.success('Profile photo updated')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
      setAvatarPreview(null)
    } finally {
      setUploadingAvatar(false)
    }
  }

  function handleProfileSave() {
    startProfileTransition(async () => {
      const fd = new FormData()
      fd.append('name', name)
      fd.append('specialization', specialization)
      fd.append('qualification', qualification)
      fd.append('experience_years', experienceYears)
      fd.append('bio', bio)
      fd.append('languages', languages)
      try {
        await updateProfile(fd)
        toast.success('Profile saved')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save')
      }
    })
  }

  function handlePasswordSave() {
    startPasswordTransition(async () => {
      const fd = new FormData()
      fd.append('currentPassword', currentPassword)
      fd.append('newPassword', newPassword)
      fd.append('confirmPassword', confirmPassword)
      try {
        await changePassword(fd)
        toast.success('Password changed')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to change password')
      }
    })
  }

  const avatarSrc = avatarPreview ?? profile.avatar_url

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-500 mt-1">Manage your personal and professional information.</p>
      </div>

      {/* ── Avatar ─────────────────────────────────────────── */}
      <section className="bg-white rounded-2xl border border-slate-200/60 p-6" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div className="flex items-center gap-5">
          <div className="relative shrink-0">
            {avatarSrc ? (
              <Image
                src={avatarSrc}
                alt={profile.name}
                width={80}
                height={80}
                className="w-20 h-20 rounded-full object-cover ring-2 ring-slate-100"
              />
            ) : (
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-bold ring-2 ring-slate-100"
                style={{ background: `linear-gradient(135deg, ${primaryColor}99, ${primaryColor})` }}
              >
                {getInitials(profile.name)}
              </div>
            )}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full border-2 border-white flex items-center justify-center shadow-sm transition-opacity hover:opacity-90"
              style={{ backgroundColor: primaryColor }}
              title="Change photo"
            >
              {uploadingAvatar
                ? <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <Camera size={13} className="text-white" />
              }
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{profile.name}</p>
            <p className="text-sm text-slate-500 capitalize">{profile.role.replace('_', ' ')}</p>
            <p className="text-xs text-slate-400 mt-1">JPG, PNG or WebP · max 5 MB</p>
          </div>
        </div>
      </section>

      {/* ── Basic + Professional Info ───────────────────────── */}
      <section className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-5" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
          <User size={15} style={{ color: primaryColor }} />
          <h2 className="text-sm font-semibold text-slate-700">Personal & Professional Info</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-600">Full Name <span className="text-red-400">*</span></Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Dr. John Doe" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-600">Specialization</Label>
            <Input value={specialization} onChange={e => setSpecialization(e.target.value)} placeholder="e.g. Orthodontist" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-600">Qualification</Label>
            <Input value={qualification} onChange={e => setQualification(e.target.value)} placeholder="e.g. BDS, MDS" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-600">Years of Experience</Label>
            <Input
              type="number"
              min={0}
              max={60}
              value={experienceYears}
              onChange={e => setExperienceYears(e.target.value)}
              placeholder="e.g. 8"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-semibold text-slate-600">Languages Spoken</Label>
            <Input value={languages} onChange={e => setLanguages(e.target.value)} placeholder="e.g. English, Urdu" />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-semibold text-slate-600">Short Bio</Label>
            <Textarea
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="A brief description shown to patients on the booking portal..."
              rows={3}
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            onClick={handleProfileSave}
            disabled={profilePending}
            size="sm"
            style={{ backgroundColor: primaryColor }}
          >
            {profilePending
              ? <span className="flex items-center gap-2"><span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</span>
              : <span className="flex items-center gap-2"><CheckCircle size={14} />Save Changes</span>
            }
          </Button>
        </div>
      </section>

      {/* ── Change Password ─────────────────────────────────── */}
      <section className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-5" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
          <Lock size={15} style={{ color: primaryColor }} />
          <h2 className="text-sm font-semibold text-slate-700">Change Password</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-semibold text-slate-600">Current Password</Label>
            <Input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-600">New Password</Label>
            <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-600">Confirm New Password</Label>
            <Input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••" />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            onClick={handlePasswordSave}
            disabled={passwordPending || !currentPassword || !newPassword || !confirmPassword}
            size="sm"
            style={(!passwordPending && currentPassword && newPassword && confirmPassword) ? { backgroundColor: primaryColor } : undefined}
          >
            {passwordPending
              ? <span className="flex items-center gap-2"><span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />Updating…</span>
              : <span className="flex items-center gap-2"><Lock size={14} />Update Password</span>
            }
          </Button>
        </div>
      </section>

      {/* ── Booking Portal Preview (doctors only) ──────────── */}
      {profile.role === 'doctor' && (
        <section className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-3" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
            <Stethoscope size={15} style={{ color: primaryColor }} />
            <h2 className="text-sm font-semibold text-slate-700">Booking Portal Preview</h2>
            <span className="ml-auto text-[11px] text-slate-400">How patients see you</span>
          </div>
          <div className="flex items-start gap-4 p-4 rounded-xl border-2 border-slate-100 bg-slate-50/60 max-w-[220px]">
            {avatarSrc ? (
              <Image src={avatarSrc} alt={name} width={56} height={56} className="w-14 h-14 rounded-full object-cover shrink-0" />
            ) : (
              <div className="w-14 h-14 rounded-full flex items-center justify-center text-white text-lg font-bold shrink-0"
                style={{ background: `linear-gradient(135deg, ${primaryColor}99, ${primaryColor})` }}>
                {getInitials(name)}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-slate-800 truncate">{name}</p>
              {specialization && <p className="text-[11px] text-slate-500 truncate">{specialization}</p>}
              {qualification && <p className="text-[11px] text-slate-400 truncate">{qualification}</p>}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
