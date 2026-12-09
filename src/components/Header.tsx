import { Suspense } from 'react'
import Link from 'next/link'
import { connection } from 'next/server'
import { createServerSupabase } from '@/lib/supabase/server'

async function SignOut() {
  await connection()
  const supabase = await createServerSupabase()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return null
  return (
    <form action="/auth/signout" method="post">
      <button type="submit" className="text-sm text-slate-300 underline hover:text-white">
        Sign out
      </button>
    </form>
  )
}

export default function Header() {
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex w-full max-w-[480px] items-start justify-between gap-4 px-4 py-3">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold">AyWait</span>
            <span className="rounded bg-amber px-1.5 py-0.5 text-xs font-bold text-navy">PH</span>
          </Link>
          <p className="mt-0.5 text-sm text-slate-300">Pause muna bago sumakay</p>
        </div>
        <Suspense fallback={null}>
          <SignOut />
        </Suspense>
      </div>
    </header>
  )
}
