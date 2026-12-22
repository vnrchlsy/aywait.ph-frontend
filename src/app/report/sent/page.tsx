import { Suspense } from 'react'
import { connection } from 'next/server'
import SafetyHelp from '@/components/SafetyHelp'
import TellAFriend from '@/components/TellAFriend'
import { Button, Plate } from '@/components/ui'
import { normalizePlate } from '@/lib/plate'

export const metadata = { title: 'Report sent · AyWait PH' }

const STEPS = [
  { title: 'Sent', note: 'Just now', done: true },
  { title: 'Checked by a moderator', note: 'We confirm it against your booking screenshot.', done: false },
  { title: 'Shown on the plate’s page', note: 'As "Passenger". Your name, email, ride time and area are never shown.', done: false },
]

export default function ReportSentPage({ searchParams }: PageProps<'/report/sent'>) {
  return (
    <div className="mx-auto w-full max-w-md space-y-6 py-4">
      <div className="text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 grid h-14 w-14 place-items-center border-[3px] border-line bg-sign text-2xl font-black text-plate-ink shadow-hard"
        >
          ✓
        </div>
        <h1 className="text-2xl font-black leading-none text-ink">Salamat! Your report is in.</h1>
        <Suspense fallback={<p className="mt-1 min-h-6" aria-hidden="true" />}>
          <Helped searchParams={searchParams} />
        </Suspense>
      </div>

      <ol className="ml-4 border-l-[3px] border-line pl-5">
        {STEPS.map((s) => (
          <li key={s.title} className="relative mb-4 last:mb-0">
            <span
              aria-hidden="true"
              className={`absolute -left-[1.95rem] top-1 h-3 w-3 border-[3px] ${
                s.done ? 'border-line bg-ink' : 'border-line bg-surface'
              }`}
            />
            <b className="block text-ink">{s.title}</b>
            <span className="text-sm text-muted">{s.note}</span>
          </li>
        ))}
      </ol>

      <SafetyHelp />

      <div className="space-y-3">
        <Button variant="primary" href="/" className="w-full">
          Check another plate
        </Button>
        <TellAFriend />
      </div>
    </div>
  )
}

async function Helped({ searchParams }: { searchParams: PageProps<'/report/sent'>['searchParams'] }) {
  await connection()
  const { plate } = await searchParams
  const valid = typeof plate === 'string' ? normalizePlate(plate) : null
  return (
    <p className="mt-1 text-muted">
      {valid ? (
        <>
          You just helped the next passenger who checks <Plate value={valid} size="sm" />.
        </>
      ) : (
        'You just helped the next passenger.'
      )}
    </p>
  )
}
