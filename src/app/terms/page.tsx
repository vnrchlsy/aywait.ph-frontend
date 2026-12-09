import Link from 'next/link'

import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Terms of use · AyWait PH' }

export default function TermsPage() {
  return (
    <div className="space-y-4 text-slate-700">
      <h1 className="text-2xl font-bold text-slate-900">Terms of use</h1>
      <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Draft — last updated December 9, 2026.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">What reports are</h2>
      <p>
        Reports on AyWait are passengers&apos; own accounts, or links to public posts. They are
        not statements by AyWait. We don&apos;t guarantee they are accurate or complete, and
        AyWait does not rate or score anyone. Use your own judgment.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">Submitting reports</h2>
      <p>
        Submit only a true account of a ride you took. Don&apos;t include personal information
        such as names, faces or addresses. False reports, personal information and harassment are
        misuse, and we remove them.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">Takedowns</h2>
      <p>
        If a report is wrong, use{' '}
        <Link href="/review" className="text-amber-700 underline">Request a review</Link>. The
        moderator looks at it and replies by email. Removed reports are hidden from the public.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">Contact</h2>
      <p>
        Questions about these terms:{' '}
        <a href="mailto:hello@aywait.ph" className="text-amber-700 underline">hello@aywait.ph</a>.
      </p>
    </div>
  )
}
