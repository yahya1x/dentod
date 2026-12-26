'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { z } from 'zod'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'
import { createSuperAdmin } from './actions'

const setupSchema = z
  .object({
    name: z.string().min(1, 'Name is required'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type FieldErrors = Partial<Record<'name' | 'email' | 'password' | 'confirmPassword', string>>

export default function SetupForm() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFieldErrors({})
    setServerError(null)

    const form = e.currentTarget
    const formData = new FormData(form)

    const raw = {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      password: formData.get('password') as string,
      confirmPassword: formData.get('confirmPassword') as string,
    }

    const parsed = setupSchema.safeParse(raw)
    if (!parsed.success) {
      const errors: FieldErrors = {}
      for (const err of parsed.error.issues) {
        const field = err.path[0] as keyof FieldErrors
        if (!errors[field]) errors[field] = err.message
      }
      setFieldErrors(errors)
      return
    }

    startTransition(async () => {
      const result = await createSuperAdmin(formData)

      if ('error' in result) {
        setServerError(result.error)
        return
      }

      // Auto-login after account creation
      const res = await signIn('credentials', {
        email: raw.email,
        password: raw.password,
        redirect: false,
      })

      if (res?.ok) {
        router.push('/admin/dashboard')
      } else {
        router.push('/admin/login')
      }
    })
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-[420px]">
        <Card className="shadow-lg border-0 rounded-2xl">
          <CardHeader className="pb-4 pt-8 px-8 text-center">
            <div className="mb-6">
              <span className="text-3xl font-bold tracking-tight text-gray-900">
                Dento<span className="text-blue-600">D</span>
              </span>
            </div>
            <h1 className="text-xl font-semibold text-gray-800">Create your admin account</h1>
            <p className="text-sm text-gray-500 mt-1">Set up DentoD for the first time</p>
          </CardHeader>

          <CardContent className="px-8 pb-8">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Your full name"
                  autoComplete="name"
                  disabled={isPending}
                  className={fieldErrors.name ? 'border-red-400 focus-visible:ring-red-400' : ''}
                />
                {fieldErrors.name && (
                  <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  disabled={isPending}
                  className={fieldErrors.email ? 'border-red-400 focus-visible:ring-red-400' : ''}
                />
                {fieldErrors.email && (
                  <p className="text-xs text-red-500 mt-1">{fieldErrors.email}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  disabled={isPending}
                  className={
                    fieldErrors.password ? 'border-red-400 focus-visible:ring-red-400' : ''
                  }
                />
                {fieldErrors.password && (
                  <p className="text-xs text-red-500 mt-1">{fieldErrors.password}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  disabled={isPending}
                  className={
                    fieldErrors.confirmPassword ? 'border-red-400 focus-visible:ring-red-400' : ''
                  }
                />
                {fieldErrors.confirmPassword && (
                  <p className="text-xs text-red-500 mt-1">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              {serverError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3">
                  <p className="text-sm text-red-600">{serverError}</p>
                </div>
              )}

              <Button
                type="submit"
                className="w-full mt-2 h-10 font-medium transition-all"
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating account…
                  </>
                ) : (
                  'Create Account'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
