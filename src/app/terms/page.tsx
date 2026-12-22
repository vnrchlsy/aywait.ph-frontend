import Link from 'next/link'

import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Terms of use · AyWait PH' }

const H2 = 'pt-2 text-lg font-black text-ink'
const A = 'font-semibold text-ink underline'

export default function TermsPage() {
  return (
    <div className="space-y-4 text-ink">
      <h1 className="text-3xl font-black leading-none text-ink">Terms of use</h1>
      <p className="border-[3px] border-line bg-sign px-3 py-2 text-sm font-semibold text-plate-ink">
        Effective [LAUNCH DATE].
      </p>
      <p>
        By using AyWait you agree to these terms. If you don&apos;t agree, please don&apos;t use
        the site.
      </p>

      <h2 className={H2}>Who runs AyWait</h2>
      <p>
        AyWait is run by [OPERATOR NAME], an individual based in the Philippines. &ldquo;AyWait&rdquo;,
        &ldquo;we&rdquo; and &ldquo;us&rdquo; in these terms mean [OPERATOR NAME].
      </p>

      <h2 className={H2}>Who can use it</h2>
      <p>
        Anyone can check a plate. To submit a report or file a dispute you must be 18 or older.
      </p>

      <h2 className={H2}>Not an emergency service</h2>
      <p>
        AyWait is not monitored in real time. If you are in danger, call 911. For complaints about
        a ride, contact your app&apos;s Safety Center or the LTFRB hotline (1342).
      </p>

      <h2 className={H2}>What reports are</h2>
      <p>
        Reports on AyWait are passengers&apos; own accounts, or links to public posts. They are
        not statements by AyWait. We don&apos;t guarantee they are accurate or complete, and
        AyWait does not rate or score anyone. Use your own judgment.
      </p>

      <h2 className={H2}>Submitting reports</h2>
      <p>
        Submit only a true account of a ride you took. Don&apos;t include personal information
        such as names, faces or addresses. False reports, personal information and harassment are
        misuse, and we remove them.
      </p>
      <p>
        You are responsible for what you submit. Don&apos;t post anything false, defamatory,
        threatening or that you don&apos;t have the right to share. If a claim is made against
        AyWait because of a report you submitted in breach of these terms, you agree to cover the
        costs that result.
      </p>
      <p>
        You keep ownership of your report. By submitting it, you allow AyWait to show it on the
        site, edit it to remove personal information, and remove it at any time.
      </p>

      <h2 className={H2}>Plate labels</h2>
      <p>
        A plate page shows one of three labels, based only on how many different
        reporters&apos; reports about that plate passed moderation: <strong>No reports yet</strong> (none),{' '}
        <strong>Reported</strong> (1 or 2) and <strong>Flagged</strong> (3 or more). Several reports from one
        passenger count once. If the only reports are hidden during a dispute, the page
        says <strong>Under review</strong>. The label is a count, not a finding, and not
        a statement by AyWait about anyone. No reports does not mean a driver is safe.
      </p>

      <h2 className={H2}>Old reports</h2>
      <p>
        Reports about rides more than 18 months ago are no longer shown, and no longer count
        toward a plate&apos;s label.
      </p>

      <h2 className={H2}>Disputes</h2>
      <p>
        If a report is wrong, the driver or vehicle owner can file a dispute at{' '}
        <Link href="/review" className={A}>Dispute</Link>. Give a
        real email address and a true reason. The disputed report is hidden while a moderator
        reviews it, usually within 48 hours. The moderator then upholds the dispute (the report is
        removed) or rejects it (the report is shown again) and emails the outcome. Hiding a report
        during review is not a finding that it was wrong; the plate page says only that a report is
        under review. A plate can have one dispute in review at a time, and the same report can be
        disputed once every 30 days. Don&apos;t file false disputes or upload anything
        that isn&apos;t yours.
      </p>

      <h2 className={H2}>No warranties</h2>
      <p>
        AyWait is a free community tool, provided as it is. We don&apos;t promise it will always be
        available, error-free or complete. To the extent the law allows, AyWait is not liable for
        any loss or harm from using the site or relying on a report, including a decision to take
        or skip a ride.
      </p>

      <h2 className={H2}>Trademarks</h2>
      <p>
        Grab, Angkas, Move It, JoyRide, Green GSM and other app names are trademarks of their
        owners. AyWait uses them only to say which app a ride was booked on, and is not
        affiliated with or endorsed by any of them.
      </p>

      <h2 className={H2}>Changes</h2>
      <p>
        We may update these terms. The date at the top shows when they last changed. Using
        AyWait after a change means you accept the new terms.
      </p>

      <h2 className={H2}>Governing law</h2>
      <p>These terms are governed by the laws of the Philippines.</p>

      <h2 className={H2}>Contact</h2>
      <p>
        Questions about these terms:{' '}
        <a href="mailto:hello@aywait.ph" className={A}>hello@aywait.ph</a>.
      </p>
    </div>
  )
}
