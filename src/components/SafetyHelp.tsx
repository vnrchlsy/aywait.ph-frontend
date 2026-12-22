/** Where to get help after a bad ride. Shown when Harassment is picked and on the "report sent" page. */
export default function SafetyHelp({ harassment = false }: { harassment?: boolean }) {
  return (
    <section aria-labelledby="safety-help" className="border-[3px] border-line bg-soft p-3 text-sm text-ink">
      <h2 id="safety-help" className="font-extrabold">
        {harassment ? "We're sorry this happened. It's not your fault." : 'Need help now?'}
      </h2>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        <li>
          In danger? Call{' '}
          <a href="tel:911" className="font-bold underline">
            911
          </a>
          .
        </li>
        <li>For harassment, any police station&apos;s Women and Children Protection Desk can take your complaint.</li>
        <li>Report it in your ride app&apos;s Safety Center too. They can act on the rider&apos;s account.</li>
        <li>Keep your booking details, messages and screenshots.</li>
      </ul>
      <p className="mt-2 text-muted">AyWait doesn&apos;t pass reports to the police or the app.</p>
    </section>
  )
}
