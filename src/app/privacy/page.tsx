import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Privacy notice · AyWait PH' }

const H2 = 'pt-2 text-lg font-black text-ink'
const MAIL = <a href="mailto:hello@aywait.ph" className="font-semibold text-ink underline">hello@aywait.ph</a>

export default function PrivacyPage() {
  return (
    <div className="space-y-4 text-ink">
      <h1 className="text-3xl font-black leading-none text-ink">Privacy notice</h1>
      <p className="border-[3px] border-line bg-sign px-3 py-2 text-sm font-semibold text-plate-ink">
        Effective [LAUNCH DATE].
      </p>
      <p>
        This explains what AyWait collects and why, under the Data Privacy Act of 2012
        (RA 10173).
      </p>

      <h2 className={H2}>Who is responsible</h2>
      <p>
        AyWait is run by [OPERATOR NAME], who is the personal information controller and acts as
        Data Protection Officer. Contact: {MAIL}.
      </p>

      <h2 className={H2}>What we collect</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Your Google account email, when you sign in to submit a report. We don&apos;t store your
          name or photo.
        </li>
        <li>What you write in a report: plate, app, date, time, area, categories and summary.</li>
        <li>
          The booking screenshot you upload with a report. Your browser removes hidden photo data, such
          as location, before it is sent.
        </li>
        <li>
          When you file a dispute: the plate and report you dispute, your reason, your email
          address, and, if you add them, supporting details and a proof photo. A dispute needs an email. We use it to send you a
          6-digit code and, later, the outcome. It is not used for anything else.
        </li>
      </ul>
      <p>Checking a plate needs no sign-in, and filing a dispute needs no account.</p>

      <h2 className={H2}>Why we use it</h2>
      <p>
        We process this data for our legitimate interest, and the public&apos;s, in commuter
        safety: helping passengers check a ride before they get on (RA 10173, Section 12(f)). We
        use your email only to run your account or your dispute. We don&apos;t sell data or use
        it for ads.
      </p>

      <h2 className={H2}>Who sees it</h2>
      <p>
        Once approved, a report&apos;s plate, app, date, categories and summary are public. Harassment
        reports show only the month, not the date. The time and area are seen only by the moderators.
        The summary is free text you write, so don&apos;t put personal details in it. You appear only as &ldquo;Passenger&rdquo;. Your email, your booking screenshot, and a
        disputer&apos;s email, supporting details and proof photo are seen only by the moderators and are never shown
        publicly. When a dispute comes in, moderators are notified; the notification does not
        include your email, your supporting details or the proof photo.
      </p>

      <h2 className={H2}>For drivers and vehicle owners</h2>
      <p>
        A plate number linked to reports may identify you, so this notice covers you too. We
        don&apos;t collect your name, and reports must not include it. Plate pages are kept out of
        search engines. You can dispute a report on the Dispute page, or email us to ask what we
        hold about a plate, or to correct or remove it.
      </p>

      <h2 className={H2}>Disputes</h2>
      <p>
        When a dispute is submitted, the report it names is hidden while we review it, usually
        within 48 hours. If the dispute is rejected the report is shown again; if it is upheld the
        report stays removed. We email the disputer the outcome. Proof photos are deleted within
        30 days of a decision.
      </p>

      <h2 className={H2}>How long we keep it</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Reports about rides more than 18 months ago are hidden from the public automatically.
        </li>
        <li>
          Removed and expired reports are kept in the moderators&apos; records so we can handle
          disputes and legal requests.
        </li>
        <li>
          Booking screenshots are deleted within 30 days after we publish, reject or remove the
          report. If it is disputed, we keep the screenshot until 30 days after that decision.
        </li>
        <li>Proof photos from disputes are deleted within 30 days of a decision.</li>
        <li>
          Ask us to delete your data at {MAIL} and we will remove your report from public view and
          delete your account email and any screenshot you uploaded.
        </li>
      </ul>

      <h2 className={H2}>Services we use</h2>
      <p>
        Supabase (database and storage), Vercel (hosting), Google (sign-in) and Cloudflare
        Turnstile (bot check on the dispute form), and an email service that sends dispute codes and outcomes process data for us.
        Some of them store data outside the Philippines. We use providers that protect data to a
        standard comparable to RA 10173.
      </p>

      <h2 className={H2}>Cookies</h2>
      <p>
        We use only the cookies needed to keep you signed in and to run the bot check on the dispute
        form. No ads, no analytics and no tracking cookies.
      </p>

      <h2 className={H2}>If something goes wrong</h2>
      <p>
        If a personal data breach puts you at real risk, we will tell you and the National Privacy
        Commission as RA 10173 requires.
      </p>

      <h2 className={H2}>Your rights</h2>
      <p>
        Under RA 10173 you may ask to see, correct or delete the personal data we hold about you,
        or object to how we use it. Use the email above. If you&apos;re not satisfied with our
        answer, you can complain to the National Privacy Commission (privacy.gov.ph).
      </p>
    </div>
  )
}
