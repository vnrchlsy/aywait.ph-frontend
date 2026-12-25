import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import PlateSearch from '@/components/PlateSearch'
import { Button, Plate } from '@/components/ui'
import ReportCard from '@/components/ReportCard'
import ShareTrip from '@/components/ShareTrip'
import TripLogNotice from '@/components/TripLogNotice'
import VerdictBanner from '@/components/VerdictBanner'
import { normalizePlate } from '@/lib/plate'
import { getPlateSummary, getPublicReports } from '@/lib/queries'
import type { Metadata } from 'next'

// Keep plate pages, which name a vehicle alongside allegations, out of search results.
export const metadata: Metadata = { robots: { index: false, follow: false } }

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
    return <PlateSearch invalid />
  }
  if (plate !== raw) {
    redirect('/plate/' + plate)
  }

  const [summary, reports] = await Promise.all([getPlateSummary(plate), getPublicReports(plate)])
  const count = summary?.report_count ?? reports.length
  const counts = summary?.category_counts ?? {}

  return (
    <div className="space-y-6">
      <PlateSearch defaultValue={plate} />
      <h1 className="flex justify-center">
        <Plate value={summary?.plate_display ?? plate} size="lg" />
      </h1>
      <VerdictBanner
        count={count}
        sources={summary?.source_count ?? count}
        underReview={summary?.under_review_count ?? 0}
        lastIncidentDate={summary?.last_incident_date ?? null}
        categoryCounts={counts}
      />
      <ShareTrip key={plate} plate={summary?.plate_display ?? plate} />
      {reports.length > 0 && (
        <section className="space-y-3">
          <TripLogNotice />
          {reports.map((r) => (
            <ReportCard key={r.id} report={r} />
          ))}
        </section>
      )}
      {reports.length > 0 && (
        <Button variant="ghost" href={`/review?plate=${plate}`} className="w-full">
          Dispute or Request Review
        </Button>
      )}
      <div className="sticky bottom-[var(--tabbar-h,0px)] z-10 -mx-4 border-t border-line bg-bg px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <Button variant="report" href={`/report?plate=${plate}`} className="w-full">
          Report a ride
        </Button>
      </div>
    </div>
  )
}
