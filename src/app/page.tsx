import PlateSearch from '@/components/PlateSearch'
import ShareTrip from '@/components/ShareTrip'

export default function Home() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Pause muna bago sumakay</h1>
      <p className="text-slate-600">Look up a plate number before you ride.</p>
      <PlateSearch />
      <ShareTrip />
    </div>
  )
}
