import type { Metadata } from 'next'
import { redirect, notFound } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getTenantHeaders } from '@/lib/tenant-helpers'
import { PageHeader } from '@/components/page-header'
import { PatientDetail } from '@/components/patients/patient-detail'
import { getPatientDetail, getPatientAppointments, getPatientClinicalNotes } from './actions'
import { getOrCreateChart } from './dental-chart-actions'
import { getTreatmentPlans } from './treatment-actions'
import { getPrescriptions } from './prescription-actions'
import { getXrays } from './xray-actions'
import { getPostOpInstructions, getPostOpTemplatesForSelect } from './postop-actions'
import { getPatientInvoices } from '@/app/(tenant)/billing/actions'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const tenant = await getTenantHeaders()
  const patient = await getPatientDetail(tenant.schema, id)
  if (!patient) return { title: 'Patient' }
  return { title: patient.full_name }
}

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await auth()
  if (!session?.user) redirect('/login')

  const tenant = await getTenantHeaders()
  const patient = await getPatientDetail(tenant.schema, id)
  if (!patient) notFound()

  const [appointments, clinicalNotes, dentalChart, treatmentPlans, prescriptions, xrays, postOpInstructions, postOpTemplates, patientInvoices] = await Promise.all([
    getPatientAppointments(tenant.schema, id),
    tenant.modules.includes('clinical_notes')
      ? getPatientClinicalNotes(tenant.schema, id)
      : Promise.resolve([]),
    tenant.modules.includes('dental_charting')
      ? getOrCreateChart(id)
      : Promise.resolve(null),
    tenant.modules.includes('treatment_plans')
      ? getTreatmentPlans(id)
      : Promise.resolve([]),
    tenant.modules.includes('prescriptions')
      ? getPrescriptions(id)
      : Promise.resolve([]),
    tenant.modules.includes('xray_uploads')
      ? getXrays(id)
      : Promise.resolve([]),
    tenant.modules.includes('post_op')
      ? getPostOpInstructions(id)
      : Promise.resolve([]),
    tenant.modules.includes('post_op')
      ? getPostOpTemplatesForSelect()
      : Promise.resolve([]),
    tenant.modules.includes('billing')
      ? getPatientInvoices(id)
      : Promise.resolve([]),
  ])

  return (
    <>
      <PageHeader
        title={patient.full_name}
        description="Patient details"
      />
      <PatientDetail
        patient={patient}
        appointments={appointments}
        clinicalNotes={clinicalNotes}
        modules={tenant.modules}
        userRole={session.user.role}
        userId={session.user.id}
        schema={tenant.schema}
        primaryColor={tenant.primaryColor}
        chartId={dentalChart?.chart.id ?? null}
        toothConditions={dentalChart?.conditions ?? []}
        treatmentPlans={treatmentPlans}
        prescriptions={prescriptions}
        xrays={xrays}
        postOpInstructions={postOpInstructions}
        postOpTemplates={postOpTemplates}
        clinicName={tenant.name}
        patientInvoices={patientInvoices}
      />
    </>
  )
}
