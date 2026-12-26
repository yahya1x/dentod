import { Check, X } from 'lucide-react'
import type { CompetitorData } from '@/data/comparisons/types'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function CellValue({ value }: { value: boolean | string }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center justify-center">
        <Check className="h-5 w-5 text-emerald-500" strokeWidth={2.5} />
      </span>
    )
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center justify-center">
        <X className="h-5 w-5 text-slate-300" strokeWidth={2.5} />
      </span>
    )
  }
  return <span className="text-sm text-slate-700">{value}</span>
}

// ---------------------------------------------------------------------------
// ComparisonTable — single competitor
// ---------------------------------------------------------------------------

export function ComparisonTable({ data }: { data: CompetitorData }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200/60 shadow-sm">
      <table className="min-w-[640px] w-full border-collapse text-left">
        {/* Header */}
        <thead>
          <tr className="bg-slate-50">
            <th className="w-1/2 px-6 py-4 text-sm font-semibold text-slate-500 uppercase tracking-wide">
              Feature
            </th>
            <th className="w-1/4 px-6 py-4 text-sm font-semibold text-teal-700 uppercase tracking-wide bg-teal-50/50 text-center">
              DentoD
            </th>
            <th className="w-1/4 px-6 py-4 text-sm font-semibold text-slate-500 uppercase tracking-wide text-center">
              {data.name}
            </th>
          </tr>
        </thead>

        {/* Body — grouped by category */}
        <tbody>
          {data.features.map((group) => (
            <>
              {/* Category row */}
              <tr key={`cat-${group.category}`} className="bg-slate-50/80 border-t border-slate-200/60">
                <td
                  colSpan={3}
                  className="px-6 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-widest"
                >
                  {group.category}
                </td>
              </tr>

              {/* Feature rows */}
              {group.items.map((item, idx) => (
                <tr
                  key={`${group.category}-${item.feature}`}
                  className={`border-t border-slate-100 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'} hover:bg-slate-50/60 transition-colors`}
                >
                  <td className="px-6 py-3.5 text-sm text-slate-700 font-medium">{item.feature}</td>
                  <td className="px-6 py-3.5 text-center bg-teal-50/20">
                    <CellValue value={item.dentod} />
                  </td>
                  <td className="px-6 py-3.5 text-center">
                    <CellValue value={item.competitor} />
                  </td>
                </tr>
              ))}
            </>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ---------------------------------------------------------------------------
// MultiComparisonTable — all competitors side by side (overview page)
// ---------------------------------------------------------------------------

const OVERVIEW_FEATURES: {
  category: string
  feature: string
  dentod: boolean | string
  opendental: boolean | string
  dentrix: boolean | string
  curveDental: boolean | string
}[] = [
  { category: 'Infrastructure', feature: 'Cloud-Based', dentod: true, opendental: false, dentrix: 'Ascend only', curveDental: true },
  { category: 'Infrastructure', feature: 'Setup Time', dentod: '5 minutes', opendental: 'Days', dentrix: 'Days to weeks', curveDental: '30-60 min' },
  { category: 'Infrastructure', feature: 'Mobile Access', dentod: true, opendental: false, dentrix: 'Ascend only', curveDental: true },
  { category: 'Infrastructure', feature: 'Automatic Updates', dentod: true, opendental: false, dentrix: false, curveDental: true },
  { category: 'Infrastructure', feature: 'Annual Contract Required', dentod: false, opendental: false, dentrix: true, curveDental: true },
  { category: 'Branding', feature: 'White-Label Branding', dentod: true, opendental: false, dentrix: false, curveDental: false },
  { category: 'Branding', feature: 'Custom Subdomain', dentod: true, opendental: false, dentrix: false, curveDental: false },
  { category: 'Patient Experience', feature: 'Online Booking Portal', dentod: 'Included', opendental: 'Extra fee', dentrix: 'Paid add-on', curveDental: 'Included' },
  { category: 'Patient Experience', feature: 'Automated Reminders', dentod: 'Included', opendental: 'Extra fee', dentrix: 'Paid add-on', curveDental: 'Included' },
  { category: 'Patient Experience', feature: 'Pre-Visit Intake Forms', dentod: true, opendental: false, dentrix: 'Paid add-on', curveDental: true },
  { category: 'Clinical', feature: 'Dental Charting', dentod: 'FDI (5-surface)', opendental: 'FDI + Universal', dentrix: 'Full charting', curveDental: 'Full charting' },
  { category: 'Clinical', feature: 'Treatment Plans', dentod: true, opendental: true, dentrix: true, curveDental: true },
  { category: 'Clinical', feature: 'Clinical Notes', dentod: true, opendental: true, dentrix: true, curveDental: true },
  { category: 'Billing', feature: 'Invoicing', dentod: true, opendental: true, dentrix: true, curveDental: true },
  { category: 'Pricing', feature: 'Starting Price', dentod: '$29/mo', opendental: '$179/provider/mo', dentrix: '$400+/mo', curveDental: '$350+/mo' },
]

const CATEGORIES = Array.from(new Set(OVERVIEW_FEATURES.map((f) => f.category)))

export function MultiComparisonTable({
  competitors,
}: {
  competitors: CompetitorData[]
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200/60 shadow-sm">
      <table className="min-w-[800px] w-full border-collapse text-left">
        {/* Header */}
        <thead>
          <tr className="bg-slate-50">
            <th className="w-[30%] px-6 py-4 text-sm font-semibold text-slate-500 uppercase tracking-wide">
              Feature
            </th>
            <th className="px-6 py-4 text-sm font-semibold text-teal-700 uppercase tracking-wide bg-teal-50/50 text-center">
              DentoD
            </th>
            {competitors.map((c) => (
              <th
                key={c.slug}
                className="px-6 py-4 text-sm font-semibold text-slate-500 uppercase tracking-wide text-center"
              >
                {c.name}
              </th>
            ))}
          </tr>
        </thead>

        {/* Body */}
        <tbody>
          {CATEGORIES.map((cat) => {
            const rows = OVERVIEW_FEATURES.filter((f) => f.category === cat)
            return (
              <>
                {/* Category row */}
                <tr key={`cat-${cat}`} className="bg-slate-50/80 border-t border-slate-200/60">
                  <td
                    colSpan={2 + competitors.length}
                    className="px-6 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-widest"
                  >
                    {cat}
                  </td>
                </tr>

                {/* Feature rows */}
                {rows.map((row, idx) => (
                  <tr
                    key={row.feature}
                    className={`border-t border-slate-100 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'} hover:bg-slate-50/60 transition-colors`}
                  >
                    <td className="px-6 py-3.5 text-sm text-slate-700 font-medium">{row.feature}</td>
                    <td className="px-6 py-3.5 text-center bg-teal-50/20">
                      <CellValue value={row.dentod} />
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <CellValue value={row.opendental} />
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <CellValue value={row.dentrix} />
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <CellValue value={row.curveDental} />
                    </td>
                  </tr>
                ))}
              </>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
