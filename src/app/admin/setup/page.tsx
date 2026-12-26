import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { isFirstRun } from '@/lib/first-run'
import SetupForm from './setup-form'

export const metadata: Metadata = { title: 'Setup' }

export default async function SetupPage() {
  const firstRun = await isFirstRun()

  if (!firstRun) {
    redirect('/admin/dashboard')
  }

  return <SetupForm />
}
