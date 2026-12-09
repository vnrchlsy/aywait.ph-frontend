import { Suspense } from 'react'
import { publicEnv } from '@/lib/env'
import { normalizePlate } from '@/lib/plate'
import ReviewForm from './ReviewForm'

export const metadata = { title: 'Request a review · AyWait PH' }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default function ReviewPage({ searchParams }: PageProps<'/review'>) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">Request a review</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <ReviewBody searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function ReviewBody({ searchParams }: { searchParams: PageProps<'/review'>['searchParams'] }) {
  const { plate, report } = await searchParams
  const rawPlate = typeof plate === 'string' ? plate : ''
  const plateValue = normalizePlate(rawPlate) ?? rawPlate
  const reportId = typeof report === 'string' && UUID.test(report) ? report : ''

  return (
    <>
      <p className="text-ink">
        Think a plate is wrong or a report is false? Tell us and we&apos;ll look into it.
      </p>
      {plateValue && <p className="text-lg font-black tracking-wider text-ink">{plateValue}</p>}
      {reportId && <p className="text-sm text-muted">About one report</p>}
      <ReviewForm
        defaultPlate={plateValue}
        reportId={reportId}
        siteKey={publicEnv().turnstileSiteKey}
      />
    </>
  )
}
