import Link from 'next/link'

export default function Header() {
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto w-full max-w-[480px] px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl font-bold">AyWait</span>
          <span className="rounded bg-amber px-1.5 py-0.5 text-xs font-bold text-navy">PH</span>
        </Link>
        <p className="mt-0.5 text-sm text-slate-300">Pause muna bago sumakay</p>
      </div>
    </header>
  )
}
