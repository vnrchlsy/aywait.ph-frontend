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
    <div className="mx-auto w-full max-w-md space-y-4">
      <h1 className="sr-only">Report a ride</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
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
        <ReportForm userId={data.user.id} today={manilaToday()} defaultPlate={prefill ?? (typeof plate === 'string' ? plate : '')} />
      ) : (
        <>
          <h2 className="text-2xl font-black leading-none text-ink">Report a ride</h2>
          <p className="text-ink">Sign in to report a ride. You&apos;ll need your booking screenshot.</p>
          {error === 'signin' && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              Sign-in didn&apos;t work. Try again.
            </p>
          )}
          <SignIn next={prefill ? `/report?plate=${prefill}` : '/report'} />
        </>
      )}
    </>
  )
}
