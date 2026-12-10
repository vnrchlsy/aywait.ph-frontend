import { Suspense } from 'react'
import Form from 'next/form'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { Button, Card, PlateInput } from '@/components/ui'
import { publicEnv } from '@/lib/env'
import { normalizePlate } from '@/lib/plate'
import { getPublicReports } from '@/lib/queries'
import { REPORT_NOT_FOUND } from '@/lib/schemas'
import DisputeFlow, { type PickerReport } from './DisputeFlow'

export const metadata = { title: 'Request record review or removal · AyWait PH' }

export default function ReviewPage({ searchParams }: PageProps<'/review'>) {
  return (
    <div className="mx-auto w-full max-w-md space-y-5">
      <div>
        <h1 className="text-3xl font-black text-ink">Request Record Review or Removal</h1>
        <p className="mt-1 text-muted">
          AyWait respects due process, accuracy, and data privacy. If you are the registered vehicle owner or assigned
          driver for this plate number and believe an entry is inaccurate, misidentified, resolved with your platform,
          or relates to a previous owner, you may submit a review request below.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <ReviewBody searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function ReviewBody({ searchParams }: { searchParams: PageProps<'/review'>['searchParams'] }) {
  await connection()
  const { plate: rawPlate, report: rawReport } = await searchParams
  const plateParam = typeof rawPlate === 'string' ? rawPlate : ''
  const plate = normalizePlate(plateParam)

  if (!plate) return <PlateStep defaultValue={plateParam} invalid={plateParam !== ''} />

  const requested = typeof rawReport === 'string' ? rawReport : ''
  if (plate !== plateParam) {
    redirect(`/review?plate=${plate}${requested ? `&report=${encodeURIComponent(requested)}` : ''}`)
  }

  // Only this plate's public (verified) reports can be disputed.
  const reports: PickerReport[] = (await getPublicReports(plate)).map((r) => ({
    id: r.id,
    incident_date: r.incident_date,
    platform: r.platform,
    categories: r.categories,
  }))
  const preselected = reports.some((r) => r.id === requested) ? requested : ''
  const reportNotFound = requested !== '' && !preselected

  if (reports.length === 0) {
    return (
      <>
        {reportNotFound && (
          <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">
            {REPORT_NOT_FOUND}
          </p>
        )}
        <Card>
          <p className="text-ink">This plate has no public reports to dispute.</p>
        </Card>
        <Button variant="ghost" href={`/plate/${plate}`} className="w-full">
          Back to the plate
        </Button>
      </>
    )
  }

  return (
    <DisputeFlow
      key={plate}
      plate={plate}
      reports={reports}
      initialReportId={preselected}
      reportNotFound={reportNotFound}
      siteKey={publicEnv().turnstileSiteKey}
    />
  )
}

function PlateStep({ defaultValue, invalid }: { defaultValue: string; invalid: boolean }) {
  return (
    <Card>
      <Form action="/review" className="space-y-4">
        <label className="block text-sm font-bold text-ink">
          Plate number
          <PlateInput
            name="plate"
            maxLength={12}
            defaultValue={defaultValue}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? 'plate-error' : undefined}
            className="mt-1 text-[clamp(1.25rem,7vw,2rem)]"
          />
        </label>
        {invalid && (
          <p id="plate-error" role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">
            Enter a valid plate number
          </p>
        )}
        <p className="text-sm text-muted">Enter the plate to see its reports, then pick the one you&apos;re disputing.</p>
        <Button type="submit" variant="primary" className="w-full">
          Find reports
        </Button>
      </Form>
    </Card>
  )
}
