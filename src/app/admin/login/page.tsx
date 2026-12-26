import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import LoginForm from './login-form'

export const metadata: Metadata = { title: 'Admin Login' }

export default async function LoginPage() {
  const session = await auth()
  if (session?.user) redirect('/admin/dashboard')
  return <LoginForm />
}
