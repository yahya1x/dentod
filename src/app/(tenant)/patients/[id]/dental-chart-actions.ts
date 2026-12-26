'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getTenantHeaders, requireModule } from '@/lib/tenant-helpers'
import { prisma } from '@/lib/db'

export interface DentalChartRow {
  id: string
  patient_id: string
  created_at: string
  updated_at: string
}

export interface ToothConditionRow {
  id: string
  chart_id: string
  tooth_number: number
  surface: string | null
  condition: string
  notes: string | null
  recorded_at: string
}

export async function getOrCreateChart(patientId: string): Promise<{
  chart: DentalChartRow
  conditions: ToothConditionRow[]
}> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'dental_charting')
  const schema = tenant.schema

  let charts = await prisma.$queryRawUnsafe<DentalChartRow[]>(
    `SELECT id, patient_id, created_at::text, updated_at::text
     FROM "${schema}".dental_charts
     WHERE patient_id = $1 LIMIT 1`,
    patientId
  )

  if (charts.length === 0) {
    charts = await prisma.$queryRawUnsafe<DentalChartRow[]>(
      `INSERT INTO "${schema}".dental_charts (patient_id)
       VALUES ($1)
       RETURNING id, patient_id, created_at::text, updated_at::text`,
      patientId
    )
  }

  const chart = charts[0]

  const conditions = await prisma.$queryRawUnsafe<ToothConditionRow[]>(
    `SELECT id, chart_id, tooth_number, surface, condition, notes, recorded_at::text
     FROM "${schema}".tooth_conditions
     WHERE chart_id = $1
     ORDER BY tooth_number, surface`,
    chart.id
  )

  return { chart, conditions }
}

export async function saveToothConditions(
  chartId: string,
  toothNumber: number,
  surfaces: { surface: string; condition: string }[],
  notes: string | null
): Promise<void> {
  const session = await auth()
  if (!session?.user) throw new Error('Unauthorized')
  const tenant = await getTenantHeaders()
  requireModule(tenant.modules, 'dental_charting')
  const schema = tenant.schema

  // Delete existing conditions for this tooth
  await prisma.$executeRawUnsafe(
    `DELETE FROM "${schema}".tooth_conditions
     WHERE chart_id = $1 AND tooth_number = $2`,
    chartId,
    toothNumber
  )

  // Insert new conditions (skip 'none' surfaces)
  for (const s of surfaces) {
    if (s.condition && s.condition !== 'none') {
      await prisma.$executeRawUnsafe(
        `INSERT INTO "${schema}".tooth_conditions (chart_id, tooth_number, surface, condition, notes)
         VALUES ($1, $2, $3, $4, $5)`,
        chartId,
        toothNumber,
        s.surface,
        s.condition,
        notes ?? null
      )
    }
  }

  // Update chart updated_at
  await prisma.$executeRawUnsafe(
    `UPDATE "${schema}".dental_charts SET updated_at = now() WHERE id = $1`,
    chartId
  )

  revalidatePath('/patients')
}
