'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

const TABS = [
  { href: '/', label: 'Check', match: (p: string) => p === '/' || p.startsWith('/plate'), icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 5 5' },
  { href: '/report', label: 'Report', match: (p: string) => p.startsWith('/report'), icon: 'M5 21V4m0 0h12l-2 4 2 4H5' },
  { href: '/review', label: 'Dispute', match: (p: string) => p.startsWith('/review'), icon: 'M12 3 2 20h20L12 3Zm0 6v5m0 3v.01' },
]

function Bar() {
  const pathname = usePathname()
  const params = useSearchParams()
  if (pathname.startsWith('/report')) return null
  if (pathname.startsWith('/review') && params.has('report')) return null

  return (
    <>
      <style>{':root{--tabbar-h:calc(64px + env(safe-area-inset-bottom))}'}</style>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-line bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid h-16 max-w-[480px] grid-cols-3">
          {TABS.map((t, i) => {
            const active = t.match(pathname)
            return (
              <li key={t.href} className={i < TABS.length - 1 ? 'border-r-[3px] border-line' : ''}>
                <Link
                  href={t.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-full min-h-11 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-black uppercase tracking-wide focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink ${
                    active ? 'bg-sign text-plate-ink' : 'text-ink'
                  }`}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square">
                    <path d={t.icon} />
                  </svg>
                  {t.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </>
  )
}

export default function TabBar() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  )
}
