import Link from 'next/link'

const LINK = 'inline-flex min-h-11 items-center hover:text-ink hover:underline'

export default function Footer() {
  return (
    <footer className="mt-8 bg-bg text-sm text-muted">
      <nav className="mx-auto flex w-full max-w-[480px] gap-5 px-4 py-2">
        <Link href="/about" className={LINK}>About</Link>
        <Link href="/privacy" className={LINK}>Privacy</Link>
        <Link href="/terms" className={LINK}>Terms</Link>
      </nav>
    </footer>
  )
}
