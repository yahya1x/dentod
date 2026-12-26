'use client'

import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { requestPatientPasswordReset } from '@/app/portal/auth-actions'

interface ForgotPasswordFormProps {
  schema: string
  clinicName: string
  logoUrl: string
  primaryColor: string
}

export function ForgotPasswordForm({ schema, clinicName, logoUrl, primaryColor }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await requestPatientPasswordReset(schema, email.trim().toLowerCase())
      setSent(true)
    } catch {
      // The action never throws for normal flows; still show the neutral message.
      setSent(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50/80">
      <div className="w-full max-w-[400px] mx-4">
        <div
          className="bg-white rounded-2xl p-8 border border-slate-200/60"
          style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04), 0 4px 16px -2px rgba(0,0,0,0.06)' }}
        >
          <div className="flex flex-col items-center mb-8">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt={clinicName} className="w-12 h-12 rounded-xl object-contain mb-3" />
            ) : (
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-3 text-white font-bold text-lg"
                style={{ backgroundColor: primaryColor }}
              >
                {clinicName.charAt(0)}
              </div>
            )}
            <h1 className="text-xl font-bold text-slate-900">Forgot password</h1>
            <p className="text-sm text-slate-400 mt-1 text-center">
              Enter your email and we&apos;ll send you a reset link.
            </p>
          </div>

          {sent ? (
            <div className="flex flex-col items-center text-center gap-3">
              <CheckCircle2 className="w-12 h-12" style={{ color: primaryColor }} />
              <p className="text-sm text-slate-600">
                If that email is registered, we&apos;ve sent a password reset link. Please check your inbox.
              </p>
              <a
                href="/portal/login"
                className="mt-2 text-[13px] font-semibold"
                style={{ color: primaryColor }}
              >
                Back to login
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email" className="text-slate-700">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  disabled={loading}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-lg text-white text-sm font-semibold transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ backgroundColor: primaryColor }}
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send reset link'
                )}
              </button>

              <a href="/portal/login" className="text-center text-[13px] text-slate-400 hover:text-slate-600">
                Back to login
              </a>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
