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
      <button type="submit" className="inline-flex min-h-11 items-center text-sm font-bold text-white/80 underline hover:text-white">
        Sign out
      </button>
    </form>
  )
}

export default function Header() {
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex w-full max-w-[480px] items-center justify-between gap-4 px-4 py-1">
        <Link href="/" className="flex min-h-11 items-center gap-2">
          <span className="text-xl font-black tracking-tight">AyWait</span>
          <span className="rounded bg-sun px-1.5 py-0.5 text-xs font-black text-navy">PH</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/about" className="inline-flex min-h-11 items-center text-sm font-bold text-white/80 hover:text-white">
            About
          </Link>
          <Suspense fallback={null}>
            <SignOut />
          </Suspense>
        </div>
      </div>
    </header>
  )
}
