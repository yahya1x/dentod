import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPublicDoctors, getPublicServices, getBookingPatient } from './actions'
import { auth } from '@/lib/auth'
import { DoctorFirstFlow } from '@/components/booking/doctor-first-flow'
import { SinglePageFlow } from '@/components/booking/single-page-flow'

export const metadata: Metadata = { title: 'Book an Appointment' }

export default async function BookingPage() {
  const h = await headers()
  const schema = h.get('x-tenant-schema')
  if (!schema || !/^tenant_[a-z0-9_]+$/.test(schema)) redirect('/login')

  const modules = h.get('x-tenant-modules')?.split(',').filter(Boolean) ?? []
  if (!modules.includes('booking_portal')) redirect('/login')

  const tenantName = h.get('x-tenant-name') ?? 'Clinic'
  const primaryColor = h.get('x-tenant-primary') ?? '#6366f1'
  const logoUrl = h.get('x-tenant-logo') ?? ''
  const bookingFlow = h.get('x-tenant-booking-flow') ?? 'doctor_first'

  const [doctors, services] = await Promise.all([
    getPublicDoctors(schema),
    getPublicServices(schema),
  ])

  const session = await auth()
  const patient =
    session?.user?.role === 'patient' && session.user.tenantSchema === schema
      ? await getBookingPatient(schema, session.user.id)
      : null

  const commonProps = {
    doctors,
    services,
    clinicName: tenantName,
    primaryColor,
    logoUrl,
    schema,
    patient,
  }

  return (
    <div className="min-h-screen bg-slate-50/80">
      {/* Clinic header */}
      <header className="bg-white border-b border-slate-200/60 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={tenantName}
              className="w-8 h-8 rounded-lg object-contain"
            />
          ) : (
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{ backgroundColor: primaryColor }}
            >
              {tenantName.charAt(0)}
            </div>
          )}
          <span className="text-base font-semibold text-slate-900">{tenantName}</span>
          <div className="ml-auto flex items-center gap-2">
            <a
              href={patient ? '/portal' : '/portal/login'}
              className="text-sm font-medium px-4 py-1.5 rounded-lg text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: primaryColor }}
            >
              {patient ? 'My Portal' : 'Patient Login'}
            </a>
            <a
              href="/login"
              className="text-sm font-medium px-4 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Staff Login
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        {bookingFlow === 'single_page' ? (
          <SinglePageFlow {...commonProps} />
        ) : (
          <DoctorFirstFlow {...commonProps} />
        )}
      </main>

      <footer className="text-center text-[11px] text-slate-400 py-6">
        Powered by <span className="font-semibold">DentoD</span>
      </footer>
    </div>
  )
}
