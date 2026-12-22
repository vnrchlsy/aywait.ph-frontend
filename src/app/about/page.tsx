import Link from 'next/link'

import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'About · AyWait PH' }

export default function AboutPage() {
  return (
    <div className="space-y-4 text-ink">
      <h1 className="text-3xl font-black leading-none text-ink">About AyWait</h1>
      <p>
        AyWait is a place to check a ride-hailing plate before you get on. Type a plate and see
        what has been reported about it. <em>Pause muna bago sumakay.</em>
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">Where reports come from</h2>
      <p>Every report has one of two labels:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>Booking checked</strong>: a passenger submitted a screenshot of their booking,
          and the moderator checked it. That is proof of the ride, not of what happened.
        </li>
        <li>
          <strong>From a public post</strong>: the moderator added it from a public Facebook,
          TikTok or Reddit post. The report links to the original post.
        </li>
      </ul>

      <h2 className="pt-2 text-lg font-black text-ink">Moderation</h2>
      <p>
        Reports are checked by a person before they go live. Passengers appear only as
        &ldquo;Passenger&rdquo;. Booking screenshots and contact emails are seen only by the
        moderator and are never shown publicly.
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">What you see on a plate page</h2>
      <p>
        A plate page opens with a plain label based on how many reports about that plate passed
        moderation:
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>No reports yet</strong>: nothing has been reported. That doesn&apos;t mean the
          driver is safe, so trust your gut.
        </li>
        <li>
          <strong>3 reports</strong> (or any number): how many reports passed moderation. If several came
          from the same passenger, the page says so.
        </li>
        <li>
          <strong>Under review</strong>: the only reports are hidden while we review a dispute.
        </li>
      </ul>
      <p>
        These labels only count reports. AyWait does not rate or score drivers, and it does not
        say a plate is safe or unsafe.
      </p>
      <p>Reports about rides older than 18 months are no longer shown.</p>

      <h2 className="pt-2 text-lg font-black text-ink">Think a report is wrong?</h2>
      <p>
        The driver or vehicle owner can file a dispute. You don&apos;t need an account. Open{' '}
        <Link href="/review" className="font-semibold text-ink underline">Dispute</Link>, pick the
        report, confirm your email with a 6-digit code, give a reason and, if you like, add
        supporting details and one photo as proof.
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          The disputed report is hidden from the plate page as soon as the dispute is submitted,
          while we review it. Only that report is hidden, and the page says a report is under
          review.
        </li>
        <li>A moderator decides, usually within 48 hours, and we email you the outcome.</li>
        <li>
          If the dispute is upheld, the report is removed. If it is rejected, the report goes back
          up.
        </li>
        <li>
          A plate can have one dispute in review at a time, and the same report can be disputed
          once every 30 days.
        </li>
      </ul>
    </div>
  )
}
