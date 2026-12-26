import { headers } from 'next/headers'
import type { Metadata } from 'next'

export async function generateMetadata(): Promise<Metadata> {
  const h = await headers()
  const name = h.get('x-tenant-name') ?? 'Clinic'
  return { title: `Book Appointment | ${name}` }
}

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
