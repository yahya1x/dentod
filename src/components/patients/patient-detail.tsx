'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  User, Mail, Phone, Calendar, Droplets, AlertTriangle,
  FileText, Phone as PhoneIcon, Plus, Receipt,
  CalendarDays,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { EmptyState } from '@/components/empty-state'
import { PatientForm } from './patient-form'
import { ClinicalNoteForm } from './clinical-note-form'
import { ClinicalNotesList } from './clinical-notes-list'
import { DentalChartTab } from './dental-chart-tab'
import { TreatmentPlansTab } from './treatment-plans-tab'
import { PrescriptionsTab } from './prescriptions-tab'
import { XraysTab } from './xrays-tab'
import { PostOpTab } from './postop-tab'
import { updatePatient } from '@/app/(tenant)/patients/actions'
import type { PatientRow } from '@/app/(tenant)/patients/actions'
import type { AppointmentDetailRow, ClinicalNoteRow } from '@/app/(tenant)/patients/[id]/actions'
import type { ToothConditionRow } from '@/app/(tenant)/patients/[id]/dental-chart-actions'
import type { TreatmentPlanRow } from '@/app/(tenant)/patients/[id]/treatment-actions'
import type { PrescriptionRow } from '@/app/(tenant)/patients/[id]/prescription-actions'
import type { XrayRow } from '@/app/(tenant)/patients/[id]/xray-actions'
import type { PostOpInstructionRow, PostOpTemplateLite } from '@/app/(tenant)/patients/[id]/postop-actions'
import type { InvoiceRow } from '@/app/(tenant)/billing/actions'

interface PatientDetailProps {
  patient: PatientRow
  appointments: AppointmentDetailRow[]
  clinicalNotes: ClinicalNoteRow[]
  modules: string[]
  userRole: string
  userId: string
  schema: string
  primaryColor?: string
  chartId?: string | null
  toothConditions?: ToothConditionRow[]
  treatmentPlans?: TreatmentPlanRow[]
  prescriptions?: PrescriptionRow[]
  xrays?: XrayRow[]
  postOpInstructions?: PostOpInstructionRow[]
  postOpTemplates?: PostOpTemplateLite[]
  clinicName?: string
  patientInvoices?: InvoiceRow[]
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value?: string | null
}) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-slate-100 last:border-0">
      <Icon className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" strokeWidth={1.5} />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">{label}</p>
        <p className="text-[13px] text-slate-800 mt-0.5">{value}</p>
      </div>
    </div>
  )
}

function statusBadge(status: string) {
  switch (status) {
    case 'scheduled':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100">Scheduled</Badge>
    case 'confirmed':
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">Confirmed</Badge>
    case 'completed':
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">Completed</Badge>
    case 'cancelled':
      return <Badge className="bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-100">Cancelled</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

function formatDate(ts: string) {
  return new Date(ts).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
}

function formatTime(ts: string) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function formatAge(dob: string | null) {
  if (!dob) return null
  const birth = new Date(dob)
  const today = new Date()
  const age = today.getFullYear() - birth.getFullYear()
  return `${formatDate(dob)} (age ${age})`
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/60 p-5 ${className}`}
      style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04), 0 1px 2px -1px rgba(0,0,0,0.04)' }}
    >
      {children}
    </div>
  )
}

function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[13px] font-semibold text-slate-500 uppercase tracking-widest mb-3">
      {children}
    </h3>
  )
}

export function PatientDetail({
  patient,
  appointments,
  clinicalNotes,
  modules,
  userRole,
  userId,
  schema,
  primaryColor = '#6366f1',
  chartId = null,
  toothConditions = [],
  treatmentPlans = [],
  prescriptions = [],
  xrays = [],
  postOpInstructions = [],
  postOpTemplates = [],
  clinicName = 'Clinic',
  patientInvoices = [],
}: PatientDetailProps) {
  const [editOpen, setEditOpen] = useState(false)
  const [noteFormOpen, setNoteFormOpen] = useState(false)
  const router = useRouter()

  const hasClinicalNotes = modules.includes('clinical_notes')
  const hasBilling = modules.includes('billing')
  const hasDentalCharting = modules.includes('dental_charting')
  const hasTreatmentPlans = modules.includes('treatment_plans')
  const hasPrescriptions = modules.includes('prescriptions')
  const hasXrays = modules.includes('xray_uploads')
  const hasPostOp = modules.includes('post_op')
  const isDoctor = userRole === 'doctor' || userRole === 'clinic_admin'

  async function handleUpdate(formData: FormData) {
    await updatePatient(patient.id, formData)
    setEditOpen(false)
    router.refresh()
  }

  const hasPersonalInfo =
    patient.email || patient.phone || patient.date_of_birth ||
    patient.gender || patient.blood_type || patient.address

  return (
    <div>
      <Tabs defaultValue="overview">
        <TabsList className="mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          {hasDentalCharting && (
            <TabsTrigger value="dental-chart">Dental Chart</TabsTrigger>
          )}
          <TabsTrigger value="appointments">
            Appointments {appointments.length > 0 ? `(${appointments.length})` : ''}
          </TabsTrigger>
          {hasTreatmentPlans && (
            <TabsTrigger value="treatments">Treatments</TabsTrigger>
          )}
          {hasClinicalNotes && (
            <TabsTrigger value="notes">Clinical Notes</TabsTrigger>
          )}
          {hasPrescriptions && (
            <TabsTrigger value="prescriptions">Prescriptions</TabsTrigger>
          )}
          {hasXrays && (
            <TabsTrigger value="xrays">X-Rays</TabsTrigger>
          )}
          {hasPostOp && (
            <TabsTrigger value="post-op">Post-Op</TabsTrigger>
          )}
          {hasBilling && (
            <TabsTrigger value="billing">Billing</TabsTrigger>
          )}
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Personal Info */}
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <div className="flex items-center justify-between mb-3">
                  <CardTitle>Personal Information</CardTitle>
                  <Dialog open={editOpen} onOpenChange={setEditOpen}>
                    <DialogTrigger render={<Button variant="outline" size="sm" />}>
                      Edit
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Edit Patient</DialogTitle>
                      </DialogHeader>
                      <PatientForm patient={patient} onSave={handleUpdate} />
                    </DialogContent>
                  </Dialog>
                </div>
                <InfoRow icon={Mail} label="Email" value={patient.email} />
                <InfoRow icon={Phone} label="Phone" value={patient.phone} />
                <InfoRow icon={Calendar} label="Date of Birth" value={formatAge(patient.date_of_birth)} />
                <InfoRow icon={User} label="Gender" value={patient.gender} />
                <InfoRow icon={Droplets} label="Blood Type" value={patient.blood_type} />
                <InfoRow icon={User} label="Address" value={patient.address} />
                {!hasPersonalInfo && (
                  <p className="text-[13px] text-slate-400 py-2">No personal information recorded yet.</p>
                )}
              </Card>

              {patient.medical_history && (
                <Card>
                  <CardTitle>Medical History</CardTitle>
                  <p className="text-[13px] text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {patient.medical_history}
                  </p>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {patient.allergies && (
                <Card className="border-amber-200/60 bg-amber-50/40">
                  <CardTitle>Allergies</CardTitle>
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <p className="text-[13px] text-amber-800 whitespace-pre-wrap">
                      {patient.allergies}
                    </p>
                  </div>
                </Card>
              )}

              {patient.emergency_contact && (
                <Card>
                  <CardTitle>Emergency Contact</CardTitle>
                  <div className="flex items-start gap-2">
                    <PhoneIcon className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <p className="text-[13px] text-slate-700">{patient.emergency_contact}</p>
                  </div>
                </Card>
              )}

              {patient.notes && (
                <Card>
                  <CardTitle>Notes</CardTitle>
                  <div className="flex items-start gap-2">
                    <FileText className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <p className="text-[13px] text-slate-700 whitespace-pre-wrap">{patient.notes}</p>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Dental Chart Tab */}
        {hasDentalCharting && (
          <TabsContent value="dental-chart">
            {chartId ? (
              <DentalChartTab chartId={chartId} conditions={toothConditions} />
            ) : (
              <p className="text-[13px] text-slate-400 py-4">
                Dental chart unavailable. Please reload the page.
              </p>
            )}
          </TabsContent>
        )}

        {/* Appointments Tab */}
        <TabsContent value="appointments">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[13px] text-slate-500">
              {appointments.length} appointment{appointments.length !== 1 ? 's' : ''}
            </p>
            <Button size="sm" nativeButton={false} render={<Link href={`/appointments/new?patient=${patient.id}`} />}>
              <Plus className="w-3.5 h-3.5" />
              Book Appointment
            </Button>
          </div>

          {appointments.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No appointments yet"
              description="Book this patient's first appointment."
              action={
                <Button size="sm" nativeButton={false} render={<Link href={`/appointments/new?patient=${patient.id}`} />}>
                  <Plus className="w-3.5 h-3.5" />
                  Book Appointment
                </Button>
              }
            />
          ) : (
            <div
              className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden"
              style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}
            >
              <div className="divide-y divide-slate-100">
                {appointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/60 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-slate-900">
                        {formatDate(appt.starts_at)}
                        <span className="font-normal text-slate-400 ml-1.5">{formatTime(appt.starts_at)}</span>
                      </p>
                      <p className="text-[12px] text-slate-400 mt-0.5">
                        {appt.service_name ?? 'General'}
                        {appt.doctor_name ? ` · ${appt.doctor_name}` : ''}
                      </p>
                    </div>
                    <div>{statusBadge(appt.status)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        {/* Treatments Tab */}
        {hasTreatmentPlans && (
          <TabsContent value="treatments">
            <TreatmentPlansTab
              patientId={patient.id}
              plans={treatmentPlans}
              appointments={appointments}
            />
          </TabsContent>
        )}

        {/* Clinical Notes Tab */}
        {hasClinicalNotes && (
          <TabsContent value="notes">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[13px] text-slate-500">
                {clinicalNotes.length} note{clinicalNotes.length !== 1 ? 's' : ''}
              </p>
              {isDoctor && (
                <>
                  <Button size="sm" variant="outline" onClick={() => setNoteFormOpen(true)}>
                    <Plus className="w-3.5 h-3.5" />
                    Add Note
                  </Button>
                  <ClinicalNoteForm
                    patientId={patient.id}
                    schema={schema}
                    doctorId={userId}
                    appointments={appointments}
                    open={noteFormOpen}
                    onOpenChange={setNoteFormOpen}
                    onSave={() => router.refresh()}
                  />
                </>
              )}
            </div>

            <ClinicalNotesList notes={clinicalNotes} primaryColor={primaryColor} />
          </TabsContent>
        )}

        {/* Prescriptions Tab */}
        {hasPrescriptions && (
          <TabsContent value="prescriptions">
            <PrescriptionsTab
              patientId={patient.id}
              patientName={patient.full_name}
              clinicName={clinicName}
              prescriptions={prescriptions}
              appointments={appointments}
              isDoctor={isDoctor}
            />
          </TabsContent>
        )}

        {/* X-Rays Tab */}
        {hasXrays && (
          <TabsContent value="xrays">
            <XraysTab
              patientId={patient.id}
              xrays={xrays}
              appointments={appointments}
            />
          </TabsContent>
        )}

        {/* Post-Op Tab */}
        {hasPostOp && (
          <TabsContent value="post-op">
            <PostOpTab
              patientId={patient.id}
              patientName={patient.full_name}
              clinicName={clinicName}
              instructions={postOpInstructions}
              templates={postOpTemplates}
              appointments={appointments}
            />
          </TabsContent>
        )}

        {/* Billing Tab */}
        {hasBilling && (
          <TabsContent value="billing">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[13px] text-slate-500">
                {patientInvoices.length} invoice{patientInvoices.length !== 1 ? 's' : ''}
              </p>
              <Button size="sm" nativeButton={false} render={<Link href={`/billing/new?patient=${patient.id}`} />}>
                <Plus className="w-3.5 h-3.5" />
                New Invoice
              </Button>
            </div>
            {patientInvoices.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="No invoices yet"
                description="Create the first invoice for this patient."
                action={
                  <Button size="sm" nativeButton={false} render={<Link href={`/billing/new?patient=${patient.id}`} />}>
                    <Plus className="w-3.5 h-3.5" />
                    New Invoice
                  </Button>
                }
              />
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden" style={{ boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)' }}>
                <div className="divide-y divide-slate-100">
                  {patientInvoices.map((inv) => {
                    const statusColors: Record<string, string> = {
                      draft: 'bg-slate-100 text-slate-500',
                      sent: 'bg-blue-100 text-blue-700',
                      partially_paid: 'bg-amber-100 text-amber-700',
                      paid: 'bg-emerald-100 text-emerald-700',
                      overdue: 'bg-red-100 text-red-700',
                    }
                    const colorClass = statusColors[inv.display_status] ?? 'bg-slate-100 text-slate-500'
                    return (
                      <Link
                        key={inv.id}
                        href={`/billing/${inv.id}`}
                        className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/60 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-semibold text-slate-900 font-mono">{inv.invoice_number}</p>
                          <p className="text-[12px] text-slate-400 mt-0.5">
                            {new Date(inv.issued_at).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[13px] font-semibold text-slate-900">
                            {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(inv.total)}
                          </p>
                          <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full mt-0.5 ${colorClass}`}>
                            {inv.display_status.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
