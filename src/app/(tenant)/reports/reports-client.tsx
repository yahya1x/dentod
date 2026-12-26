'use client'

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { MonthlyRevenue } from '@/components/reports/monthly-revenue'
import { AgingReport } from '@/components/reports/aging-report'
import { InsuranceClaims } from '@/components/reports/insurance-claims'

interface ReportsClientProps {
  modules: string[]
}

export function ReportsClient({ modules }: ReportsClientProps) {
  const hasInsurance = modules.includes('insurance')

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Financial Reports</h1>
        <p className="text-[14px] text-slate-400 font-medium mt-0.5">
          Revenue, aging, and insurance overview
        </p>
      </div>

      <Tabs defaultValue="monthly">
        <TabsList className="mb-6">
          <TabsTrigger value="monthly">Monthly Revenue</TabsTrigger>
          <TabsTrigger value="aging">Outstanding (Aging)</TabsTrigger>
          {hasInsurance && (
            <TabsTrigger value="insurance">Insurance Claims</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="monthly">
          <MonthlyRevenue />
        </TabsContent>

        <TabsContent value="aging">
          <AgingReport />
        </TabsContent>

        {hasInsurance && (
          <TabsContent value="insurance">
            <InsuranceClaims />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
