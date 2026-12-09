import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import PlateSearch from '@/components/PlateSearch'
import ReportCard, { formatDate } from '@/components/ReportCard'
import { CATEGORY_LABELS, type ReportCategory } from '@/lib/labels'
import { normalizePlate } from '@/lib/plate'
import { getPlateSummary, getPublicReports } from '@/lib/queries'

export default function PlatePage({ params }: PageProps<'/plate/[plate]'>) {
  return (
    <Suspense fallback={<p className="text-slate-600">Loading…</p>}>
      <PlateResult params={params} />
    </Suspense>
  )
}

async function PlateResult({ params }: { params: PageProps<'/plate/[plate]'>['params'] }) {
  await connection()
  const { plate: raw } = await params
  let decoded = raw
  try {
    decoded = decodeURIComponent(raw)
  } catch {
    // keep raw
  }
  const plate = normalizePlate(decoded)

  if (!plate) {
    return <PlateSearch initialError="Enter a valid plate number" />
  }
  if (plate !== raw) {
    redirect('/plate/' + plate)
  }

  const [summary, reports] = await Promise.all([getPlateSummary(plate), getPublicReports(plate)])
  const count = summary?.report_count ?? reports.length
  const counts = summary?.category_counts ?? {}
  const categories = (Object.keys(CATEGORY_LABELS) as ReportCategory[]).filter((c) => counts[c])

  return (
    <div className="space-y-6">
      <PlateSearch defaultValue={plate} />
      <section className="space-y-2">
        <h1 className="text-3xl font-bold tracking-wider">{summary?.plate_display ?? plate}</h1>
        {count > 0 ? (
          <>
            <p className="text-slate-700">
              {count} {count === 1 ? 'report' : 'reports'}
              {summary?.last_incident_date && ` · last on ${formatDate(summary.last_incident_date)}`}
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <li key={c} className="rounded-full bg-amber-100 px-2.5 py-0.5 text-sm text-amber-900">
                  {CATEGORY_LABELS[c]} {counts[c]}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-slate-700">No reports for this plate yet</p>
        )}
      </section>
      {reports.length > 0 && (
        <section className="space-y-3">
          {reports.map((r) => (
            <ReportCard key={r.id} report={r} />
          ))}
        </section>
      )}
      <nav className="flex flex-col gap-2 text-sm font-medium text-amber-700">
        <Link href={`/review?plate=${plate}`} className="underline">Request a review</Link>
        <Link href={`/report?plate=${plate}`} className="underline">Report a ride with this plate</Link>
      </nav>
    </div>
  )
}
