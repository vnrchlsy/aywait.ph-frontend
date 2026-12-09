import { Suspense } from 'react'
import Link from 'next/link'
import { connection } from 'next/server'
import PlateSearch from '@/components/PlateSearch'
import ShareTrip from '@/components/ShareTrip'
import { Button, Card } from '@/components/ui'
import { getMonthlyReportCount } from '@/lib/queries'
import { safeMonthlyCountText } from '@/lib/month'

async function MonthlyCount() {
  await connection()
  const text = await safeMonthlyCountText(getMonthlyReportCount, (e) =>
    console.error('monthly report count failed', e),
  )
  if (!text) return null
  return <p className="text-center text-sm font-bold text-muted">{text}</p>
}

export default function Home() {
  return (
    <div className="space-y-4">
      <section className="-mx-4 -mt-6 space-y-2 border-b-[3px] border-line bg-ink px-4 py-8 text-bg">
        <h1 className="text-3xl font-extrabold">Pause muna bago sumakay.</h1>
        <p>Check a plate before you ride. Report a ride so the next passenger knows.</p>
      </section>
      <Card>
        <h2 className="mb-3 text-lg font-extrabold">Check a plate</h2>
        <PlateSearch />
      </Card>
      <Card className="space-y-3">
        <h2 className="text-lg font-extrabold">Something happened on a ride?</h2>
        <p className="text-sm text-muted">
          Takes about 2 minutes. You&apos;ll need your booking screenshot.
        </p>
        <Button variant="report" href="/report" className="w-full">
          Report a ride
        </Button>
      </Card>
      <Suspense fallback={null}>
        <MonthlyCount />
      </Suspense>
      <ShareTrip />
      <p className="text-sm text-muted">
        Passenger reports are checked before they go live. Reports from public posts link to the original post.{' '}
        <Link href="/about" className="font-bold text-ink underline">
          How AyWait works
        </Link>
      </p>
    </div>
  )
}
