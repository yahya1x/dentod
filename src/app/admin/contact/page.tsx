import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { PageHeader } from '@/components/page-header'
import { ContactList } from './contact-client'

export const metadata: Metadata = { title: 'Contact Submissions' }

export default async function AdminContactPage() {
  const submissions = await prisma.contactSubmission.findMany({
    orderBy: { createdAt: 'desc' },
  })

  const unreadCount = submissions.filter((s) => !s.read).length

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Contact Submissions"
        description={`${submissions.length} total${unreadCount > 0 ? ` \u00b7 ${unreadCount} unread` : ''}`}
      />
      <ContactList submissions={submissions} />
    </div>
  )
}
