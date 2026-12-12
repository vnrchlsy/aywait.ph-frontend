'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { TABS, hideMainNav } from './nav'

function Links({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="hidden md:block">
      <ul className="flex items-center gap-1">
        {TABS.map((t) => {
          const active = pathname !== null && t.match(pathname)
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-9 items-center px-3 text-sm font-black uppercase tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sign ${
                  active ? 'bg-sign text-plate-ink' : 'hover:underline'
                }`}
              >
                {t.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function ActiveLinks() {
  const pathname = usePathname()
  const params = useSearchParams()
  if (hideMainNav(pathname, params)) return null
  return <Links pathname={pathname} />
}

export default function HeaderNav() {
  return (
    <Suspense fallback={<Links pathname={null} />}>
      <ActiveLinks />
    </Suspense>
  )
}
