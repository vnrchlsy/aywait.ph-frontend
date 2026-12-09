import Link from 'next/link'
import PlateSearch from '@/components/PlateSearch'
import ShareTrip from '@/components/ShareTrip'

export default function Home() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Pause muna bago sumakay</h1>
      <p className="text-slate-600">Look up a plate number before you ride.</p>
      <PlateSearch />
      <p className="text-sm text-slate-600">
        Passenger reports are checked before they go live. Reports from public posts link to the original post.{' '}
        <Link href="/about" className="font-medium text-amber-700 underline">
          How AyWait works
        </Link>
      </p>
      <ShareTrip />
    </div>
  )
}
