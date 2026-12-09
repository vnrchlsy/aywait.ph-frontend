import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Privacy notice · AyWait PH' }

export default function PrivacyPage() {
  return (
    <div className="space-y-4 text-ink">
      <h1 className="text-2xl font-extrabold text-ink">Privacy notice</h1>
      <p className="rounded-xl border border-line bg-soft px-3 py-2 text-sm text-ink">
        Draft — last updated December 9, 2026.
      </p>
      <p>
        This explains what AyWait collects and why, under the Data Privacy Act of 2012
        (RA 10173).
      </p>

      <h2 className="pt-2 text-lg font-extrabold text-ink">What we collect</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Your Google account email, when you sign in to submit a report. We don&apos;t store your
          name or photo.
        </li>
        <li>What you write in a report: plate, app, date, time, area, categories and summary.</li>
        <li>The booking screenshot you upload with a report.</li>
        <li>The plate, reason, message and contact email you give when you request a review.</li>
      </ul>
      <p>Checking a plate needs no sign-in.</p>

      <h2 className="pt-2 text-lg font-extrabold text-ink">Who sees it</h2>
      <p>
        Once approved, a report&apos;s plate, app, date, time (when given), area, categories and
        summary are public. The area is free text you write, so don&apos;t put personal details
        in it. You appear only as &ldquo;Passenger&rdquo;. Your email, your booking screenshot and review
        request emails are seen only by the moderator and are never shown publicly.
      </p>

      <h2 className="pt-2 text-lg font-extrabold text-ink">How long we keep it</h2>
      <p>
        Reports stay up unless removed. Removed reports are hidden from the public but kept in the
        moderator&apos;s records. To ask for your data to be deleted, email{' '}
        <a href="mailto:hello@aywait.ph" className="font-semibold text-blue underline">hello@aywait.ph</a>.
        We will remove your report from public view and delete your account email and any
        screenshot you uploaded.
      </p>

      <h2 className="pt-2 text-lg font-extrabold text-ink">Services we use</h2>
      <p>
        Supabase (database and storage), Vercel (hosting), Google (sign-in) and Cloudflare
        Turnstile (bot check on the review form) process data for us.
      </p>

      <h2 className="pt-2 text-lg font-extrabold text-ink">Your rights</h2>
      <p>
        Under RA 10173 you may ask to see, correct or delete the personal data we hold about you.
        Use the email above.
      </p>
    </div>
  )
}
