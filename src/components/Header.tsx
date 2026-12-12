import { Suspense } from 'react'
import Link from 'next/link'
import { connection } from 'next/server'
import { createServerSupabase } from '@/lib/supabase/server'
import HeaderNav from './HeaderNav'

async function SignOut() {
  await connection()
  const supabase = await createServerSupabase()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return null
  return (
    <form action="/auth/signout" method="post">
      <button type="submit" className="inline-flex min-h-11 items-center text-sm font-black uppercase tracking-wide hover:underline">
        Sign out
      </button>
    </form>
  )
}

export default function Header() {
  return (
    <header>
      <div className="bg-[#111111] text-[#f2efe6]">
        <div className="mx-auto flex w-full max-w-[480px] items-center justify-between gap-4 px-4 py-1 md:max-w-5xl md:px-6">
          <Link href="/" className="flex min-h-11 items-center">
            <span className="bg-sign px-2 py-1 font-mono text-base font-bold tracking-tight text-plate-ink">AYWAIT.PH</span>
          </Link>
          <HeaderNav />
          <div className="flex items-center gap-4">
            <Link href="/about" className="inline-flex min-h-11 items-center text-sm font-black uppercase tracking-wide hover:underline">
              About
            </Link>
            <Suspense fallback={null}>
              <SignOut />
            </Suspense>
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="hazard" />
    </header>
  )
}
