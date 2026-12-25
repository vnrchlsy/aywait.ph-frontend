'use client'

import { useState } from 'react'
import { publicEnv } from '@/lib/env'
import { createBrowserSupabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui'

const FIELD =
  'mt-1 block min-h-11 w-full border-[3px] border-line bg-bg px-3 py-2 font-normal text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

export default function SignIn({ next = '/report' }: { next?: string }) {
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const devLogin = process.env.NEXT_PUBLIC_DEV_LOGIN === 'true'

  async function google() {
    setError(undefined)
    const { siteUrl } = publicEnv()
    const { error } = await createBrowserSupabase().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(next)}` },
    })
    if (error) setError("Couldn't sign in. Try again.")
  }

  async function dev(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(undefined)
    setBusy(true)
    const fd = new FormData(e.currentTarget)
    const { error } = await createBrowserSupabase().auth.signInWithPassword({
      email: String(fd.get('email')),
      password: String(fd.get('password')),
    })
    if (error) {
      setBusy(false)
      setError("Couldn't sign in. Try again.")
      return
    }
    window.location.assign(next)
  }

  return (
    <div className="space-y-4">
      <Button variant="primary" onClick={google} className="w-full">
        Continue with Google
      </Button>
      <p className="text-sm text-ink">
        By continuing you confirm you&apos;re 18 or older and agree to the{' '}
        <a href="/terms" className="font-semibold underline" target="_blank" rel="noopener">Terms</a> and{' '}
        <a href="/privacy" className="font-semibold underline" target="_blank" rel="noopener">Privacy notice</a>.
      </p>
      <p className="text-sm text-muted">
        You&apos;ll show up only as &quot;Passenger&quot;. Your name and email are never shown.
      </p>
      {devLogin && (
        <form onSubmit={dev} className="space-y-2 border-[3px] border-dashed border-line bg-surface p-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wide text-muted">Dev sign-in</h2>
          <label className="block text-sm font-semibold text-ink">
            Email
            <input name="email" type="email" required className={FIELD} />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Password
            <input name="password" type="password" required className={FIELD} />
          </label>
          <Button type="submit" variant="ghost" disabled={busy}>
            Sign in
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  )
}
