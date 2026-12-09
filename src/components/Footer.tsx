import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="mt-8 border-t border-slate-200 text-sm text-slate-600">
      <nav className="mx-auto flex w-full max-w-[480px] gap-4 px-4 py-4">
        <Link href="/about" className="hover:text-amber-700">About</Link>
        <Link href="/privacy" className="hover:text-amber-700">Privacy</Link>
        <Link href="/terms" className="hover:text-amber-700">Terms</Link>
      </nav>
    </footer>
  )
}
