import Link from 'next/link'

const LINK = 'inline-flex min-h-11 items-center hover:text-ink hover:underline'

export default function Footer() {
  return (
    <footer className="mt-8 border-t-[3px] border-line bg-bg font-mono text-sm text-muted">
      <nav className="mx-auto flex w-full max-w-[480px] gap-5 px-4 py-2 md:max-w-5xl md:px-6">
        <Link href="/about" className={LINK}>About</Link>
        <Link href="/privacy" className={LINK}>Privacy</Link>
        <Link href="/terms" className={LINK}>Terms</Link>
      </nav>
      <section
        aria-labelledby="safe-harbor"
        className="mx-auto w-full max-w-[480px] px-4 pb-6 font-sans md:max-w-5xl md:px-6 text-xs leading-relaxed"
      >
        <h2 id="safe-harbor" className="text-xs font-bold text-ink">
          Safe-Harbor &amp; Platform Disclaimer
        </h2>
        <p className="mt-1 md:max-w-[75ch]">
          AyWait is an independent, community-driven commuter safety reference tool and is not affiliated with, endorsed
          by, or operated by Grab, Angkas, Move It, JoyRide, Green GSM, or any government agency. All incident tags represent
          individual user submissions moderated solely for basic booking verification and redaction of Personally
          Identifiable Information (PII). AyWait makes no representations or warranties regarding the absolute accuracy
          or completeness of user-contributed logs and expressly disclaims liability for user-generated content. Upon
          receipt of a valid dispute or privacy request, contested entries are placed under temporary review and removed
          where warranted. For official complaints or emergencies, please contact your ride-hailing platform&apos;s
          Safety Center, the LTFRB (1342), or the PNP (911).
        </p>
      </section>
    </footer>
  )
}
