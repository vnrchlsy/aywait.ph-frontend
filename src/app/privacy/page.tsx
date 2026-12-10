import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Privacy notice · AyWait PH' }

export default function PrivacyPage() {
  return (
    <div className="space-y-4 text-ink">
      <h1 className="text-3xl font-black leading-none text-ink">Privacy notice</h1>
      <p className="border-[3px] border-line bg-sign px-3 py-2 text-sm font-semibold text-plate-ink">
        Draft. Last updated December 10, 2026.
      </p>
      <p>
        This explains what AyWait collects and why, under the Data Privacy Act of 2012
        (RA 10173).
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">What we collect</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Your Google account email, when you sign in to submit a report. We don&apos;t store your
          name or photo.
        </li>
        <li>What you write in a report: plate, app, date, time, area, categories and summary.</li>
        <li>The booking screenshot you upload with a report.</li>
        <li>
          When you file a dispute: the plate and report you dispute, your reason, your email
          address, and, if you add them, supporting details and a proof photo. A dispute needs an email. We use it to send you a
          6-digit code and, later, the outcome. It is not used for anything else.
        </li>
      </ul>
      <p>Checking a plate needs no sign-in, and filing a dispute needs no account.</p>

      <h2 className="pt-2 text-lg font-black text-ink">Who sees it</h2>
      <p>
        Once approved, a report&apos;s plate, app, date, time (when given), area, categories and
        summary are public. The area is free text you write, so don&apos;t put personal details
        in it. You appear only as &ldquo;Passenger&rdquo;. Your email, your booking screenshot, and a
        disputer&apos;s email, supporting details and proof photo are seen only by the moderators and are never shown
        publicly. When a dispute comes in, moderators are notified; the notification does not
        include your email, your supporting details or the proof photo.
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">Disputes</h2>
      <p>
        When a dispute is submitted, the report it names is hidden while we review it, usually
        within 48 hours. If the dispute is rejected the report is shown again; if it is upheld the
        report stays removed. We email the disputer the outcome. Proof photos are deleted within
        30 days of a decision.
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">How long we keep it</h2>
      <p>
        Reports stay up unless removed. Removed reports are hidden from the public but kept in the
        moderators&apos; records. To ask for your data to be deleted, email{' '}
        <a href="mailto:hello@aywait.ph" className="font-semibold text-ink underline">hello@aywait.ph</a>.
        We will remove your report from public view and delete your account email and any
        screenshot you uploaded.
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">Services we use</h2>
      <p>
        Supabase (database and storage), Vercel (hosting), Google (sign-in) and Cloudflare
        Turnstile (bot check on the dispute form), and an email service that sends dispute codes and outcomes process data for us.
      </p>

      <h2 className="pt-2 text-lg font-black text-ink">Your rights</h2>
      <p>
        Under RA 10173 you may ask to see, correct or delete the personal data we hold about you.
        Use the email above.
      </p>
    </div>
  )
}
