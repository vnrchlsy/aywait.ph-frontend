import { Suspense } from 'react'
import { connection } from 'next/server'
import SignIn from '@/components/SignIn'
import { createServerSupabase } from '@/lib/supabase/server'
import { normalizePlate } from '@/lib/plate'
import { manilaToday } from '@/lib/schemas'
import ReportForm from './ReportForm'

export const metadata = { title: 'Report a ride · AyWait PH' }

export default function ReportPage({ searchParams }: PageProps<'/report'>) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Report a ride</h1>
      <Suspense fallback={<p className="text-slate-600">Loading…</p>}>
        <ReportBody searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function ReportBody({ searchParams }: { searchParams: PageProps<'/report'>['searchParams'] }) {
  await connection()
  const { plate, error } = await searchParams
  const supabase = await createServerSupabase()
  const { data } = await supabase.auth.getUser()
  const prefill = typeof plate === 'string' ? normalizePlate(plate) : null

  return (
    <>
      {data.user ? (
        <ReportForm userId={data.user.id} today={manilaToday()} defaultPlate={typeof plate === 'string' ? plate : ''} />
      ) : (
        <>
          <p className="text-slate-700">Sign in to report a ride. You&apos;ll need your booking screenshot.</p>
          {error === 'signin' && (
            <p role="alert" className="text-sm text-red-700">
              Sign-in didn&apos;t work. Try again.
            </p>
          )}
          <SignIn next={prefill ? `/report?plate=${prefill}` : '/report'} />
        </>
      )}
    </>
  )
}
