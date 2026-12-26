'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { Eye, EyeOff, X, UserPlus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { patientSignup } from '@/app/portal/auth-actions'

export interface SignedUpPatient {
  id: string
  name: string
  email: string
}

interface PatientSignupModalProps {
  schema: string
  primaryColor: string
  onClose: () => void
  onSuccess: (patient: SignedUpPatient) => void
}

export function PatientSignupModal({ schema, primaryColor, onClose, onSuccess }: PatientSignupModalProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [emailExists, setEmailExists] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setEmailError(null)
    setEmailExists(false)

    if (!name.trim()) return setError('Please enter your full name.')
    if (password.length < 6) return setError('Password must be at least 6 characters.')
    if (password !== confirm) return setError('Passwords do not match.')

    setLoading(true)
    try {
      await patientSignup(schema, { name: name.trim(), email: email.trim(), password })

      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        portal: 'patient',
        redirect: false,
      })

      if (result?.error) {
        setError('Account created, but sign-in failed. Please try logging in.')
        return
      }

      onSuccess({ id: '', name: name.trim(), email: email.trim().toLowerCase() })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      if (msg === 'EMAIL_EXISTS') {
        setEmailExists(true)
        setEmailError('This email is already registered. Please login first.')
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15,23,42,0.45)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header band */}
        <div
          className="relative flex flex-col items-center pt-7 pb-5 px-6 text-center"
          style={{ background: `linear-gradient(135deg, ${primaryColor}cc, ${primaryColor})` }}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mb-2">
            <UserPlus className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-lg font-bold text-white">Create your account</h3>
          <p className="text-[12px] text-white/80 mt-0.5">Just a few details to finish booking.</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 px-6 py-6">
          <div className="space-y-1.5">
            <Label htmlFor="su-name" className="text-[13px] font-semibold text-slate-700">Full Name</Label>
            <Input
              id="su-name"
              placeholder="John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="su-email" className="text-[13px] font-semibold text-slate-700">Email</Label>
            <Input
              id="su-email"
              type="email"
              placeholder="john@example.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setEmailError(null); setEmailExists(false) }}
              aria-invalid={!!emailError}
              disabled={loading}
              required
            />
            {emailError && (
              <p className="text-[12px] text-red-500">
                {emailError}{' '}
                {emailExists && (
                  <a href="/portal/login" className="font-semibold underline" style={{ color: primaryColor }}>
                    Login
                  </a>
                )}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="su-password" className="text-[13px] font-semibold text-slate-700">Password</Label>
            <div className="relative">
              <Input
                id="su-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10"
                disabled={loading}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="su-confirm" className="text-[13px] font-semibold text-slate-700">Confirm Password</Label>
            <Input
              id="su-confirm"
              type={showPassword ? 'text' : 'password'}
              placeholder="Re-enter your password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          {error && (
            <p className="text-[12px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 w-full h-10 rounded-lg text-white text-sm font-semibold transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ backgroundColor: primaryColor }}
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating account...
              </>
            ) : (
              'Create account & continue'
            )}
          </button>

          <p className="text-center text-[12px] text-slate-400">
            Already have an account?{' '}
            <a href="/portal/login" className="font-semibold" style={{ color: primaryColor }}>
              Login
            </a>
          </p>
        </form>
      </div>
    </div>
  )
}
