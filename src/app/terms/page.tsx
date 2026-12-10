import Link from 'next/link'

import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Terms of use · AyWait PH' }

export default function TermsPage() {
  return (
    <div className="space-y-4 text-ink">
      <h1 className="text-3xl font-black leading-none text-ink">Terms of use</h1>
      <p className="border-[3px] border-line bg-sign px-3 py-2 text-sm font-semibold text-plate-ink">
        Draft. Last updated December 10, 2026.
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">What reports are</h2>
      <p>
        Reports on AyWait are passengers&apos; own accounts, or links to public posts. They are
        not statements by AyWait. We don&apos;t guarantee they are accurate or complete, and
        AyWait does not rate or score anyone. Use your own judgment.
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">Submitting reports</h2>
      <p>
        Submit only a true account of a ride you took. Don&apos;t include personal information
        such as names, faces or addresses. False reports, personal information and harassment are
        misuse, and we remove them.
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">Plate labels</h2>
      <p>
        A plate page shows one of three labels, based only on how many reports about that plate
        passed moderation: <strong>No reports yet</strong> (none), <strong>Reported</strong> (1 or
        2) and <strong>Flagged</strong> (3 or more). The label is a count, not a finding, and not
        a statement by AyWait about anyone. No reports does not mean a driver is safe.
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">Disputes</h2>
      <p>
        If a report is wrong, the driver or vehicle owner can file a dispute at{' '}
        <Link href="/review" className="font-semibold text-ink underline">Dispute</Link>. Give a
        real email address and a true reason. The disputed report is hidden while a moderator
        reviews it, usually within 48 hours. The moderator then upholds the dispute (the report is
        removed) or rejects it (the report is shown again) and emails the outcome. Hiding a report
        during review is not a finding that it was wrong. A plate can have one dispute in review at
        a time and one dispute every 30 days. Don&apos;t file false disputes or upload anything
        that isn&apos;t yours.
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">Contact</h2>
      <p>
        Questions about these terms:{' '}
        <a href="mailto:hello@aywait.ph" className="font-semibold text-ink underline">hello@aywait.ph</a>.
      </p>
    </div>
  )
}
