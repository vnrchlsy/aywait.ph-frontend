import Link from 'next/link'

import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'About · AyWait PH' }

export default function AboutPage() {
  return (
    <div className="space-y-4 text-ink">
      <h1 className="text-2xl font-extrabold text-ink">About AyWait</h1>
      <p>
        AyWait is a place to check a ride-hailing plate before you get on. Type a plate and see
        what has been reported about it. <em>Pause muna bago sumakay.</em>
      </p>

      <h2 className="pt-2 text-lg font-extrabold text-ink">Where reports come from</h2>
      <p>Every report has one of two labels:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>Verified booking</strong>: a passenger submitted a screenshot of their booking,
          and the moderator checked it.
        </li>
        <li>
          <strong>From a public post</strong>: the moderator added it from a public Facebook,
          TikTok or Reddit post. The report links to the original post.
        </li>
      </ul>

      <h2 className="pt-2 text-lg font-extrabold text-ink">Moderation</h2>
      <p>
        Reports are checked by a person before they go live. Passengers appear only as
        &ldquo;Passenger&rdquo;. Booking screenshots and contact emails are seen only by the
        moderator and are never shown publicly.
      </p>

      <h2 className="pt-2 text-lg font-extrabold text-ink">What AyWait does not do</h2>
      <p>
        AyWait shows what was reported. It does not rate or score drivers, and it does not say a
        plate is safe or unsafe. No reports for a plate only means nothing has been reported yet.
      </p>

      <h2 className="pt-2 text-lg font-extrabold text-ink">Think a report is wrong?</h2>
      <p>
        Use <Link href="/review" className="font-semibold text-blue underline">Request a review</Link>{' '}
        on a plate page. The request goes to the moderator, who replies by email. Reports that are
        removed are hidden from the public.
      </p>
    </div>
  )
}
