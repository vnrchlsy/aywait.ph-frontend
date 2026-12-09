import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import PlateSearch from '@/components/PlateSearch'
import { Button, Plate, Tag } from '@/components/ui'
import ReportCard from '@/components/ReportCard'
import { formatDate } from '@/lib/formatDate'
import { CATEGORY_LABELS, type ReportCategory } from '@/lib/labels'
import { normalizePlate } from '@/lib/plate'
import { getPlateSummary, getPublicReports } from '@/lib/queries'

export default function PlatePage({ params }: PageProps<'/plate/[plate]'>) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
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
      <section className="space-y-3 text-center">
        <h1 className="flex justify-center">
          <Plate value={summary?.plate_display ?? plate} size="lg" />
        </h1>
        {count > 0 ? (
          <>
            <p className="text-sm text-muted">
              {count} {count === 1 ? 'report' : 'reports'}
              {summary?.last_incident_date && ` · last on ${formatDate(summary.last_incident_date)}`}
            </p>
            <ul className="flex flex-wrap justify-center gap-1.5">
              {categories.map((c) => (
                <li key={c}>
                  <Tag>
                    {CATEGORY_LABELS[c]} {counts[c]}
                  </Tag>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-muted">No reports for this plate yet</p>
        )}
      </section>
      {reports.length > 0 && (
        <section className="space-y-3">
          {reports.map((r) => (
            <ReportCard key={r.id} report={r} />
          ))}
        </section>
      )}
      <p className="text-center text-sm">
        <Link
          href={`/review?plate=${plate}`}
          className="inline-flex min-h-11 items-center text-muted underline"
        >
          Request a review
        </Link>
      </p>
      <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-bg px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <Button variant="report" href={`/report?plate=${plate}`} className="w-full">
          Report a ride
        </Button>
      </div>
    </div>
  )
}
