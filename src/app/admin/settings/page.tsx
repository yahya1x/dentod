import type { Metadata } from 'next'
import { Settings } from 'lucide-react'
import { PageHeader } from '@/components/page-header'
import { EmptyState } from '@/components/empty-state'

export const metadata: Metadata = { title: 'Admin Settings' }

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" />
      <EmptyState
        icon={Settings}
        title="Coming soon"
        description="Settings and configuration options will be available here."
      />
    </div>
  )
}
