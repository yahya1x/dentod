'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { DentalChart } from './dental-chart'
import { ToothSurfacePanel } from './tooth-surface-panel'
import type { ToothConditionRow } from '@/app/(tenant)/patients/[id]/dental-chart-actions'

interface DentalChartTabProps {
  chartId: string
  conditions: ToothConditionRow[]
}

export function DentalChartTab({ chartId, conditions }: DentalChartTabProps) {
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null)
  const router = useRouter()

  function handleToothSelect(fdi: number) {
    setSelectedTooth((prev) => (prev === fdi ? null : fdi))
  }

  function handleSaved() {
    router.refresh()
  }

  function handleClose() {
    setSelectedTooth(null)
  }

  return (
    <div className="space-y-5">
      {/* Chart */}
      <DentalChart
        conditions={conditions}
        selectedTooth={selectedTooth}
        onSelectTooth={handleToothSelect}
      />

      {/* Surface panel — shown below chart when tooth is selected */}
      {selectedTooth !== null && (
        <ToothSurfacePanel
          chartId={chartId}
          toothNumber={selectedTooth}
          existingConditions={conditions}
          onSaved={handleSaved}
          onClose={handleClose}
        />
      )}
    </div>
  )
}
