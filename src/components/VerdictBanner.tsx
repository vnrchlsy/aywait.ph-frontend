import { Tag } from '@/components/ui'
import { formatDate } from '@/lib/formatDate'
import { CATEGORY_LABELS, type ReportCategory } from '@/lib/labels'
import { verdictFor } from '@/lib/verdict'

const HEAD = {
  none: 'bg-none text-ink',
  reported: 'bg-warn text-plate-ink',
  flagged: 'bg-alert text-white',
} as const

export default function VerdictBanner({
  count,
  lastIncidentDate,
  categoryCounts,
}: {
  count: number
  lastIncidentDate: string | null
  categoryCounts: Partial<Record<ReportCategory, number>>
}) {
  const v = verdictFor(count)
  const categories = (Object.keys(CATEGORY_LABELS) as ReportCategory[]).filter((c) => categoryCounts[c])
  return (
    <section className="border-[3px] border-line bg-surface shadow-hard">
      <div className={`flex items-center justify-between gap-2 border-b-[3px] border-line px-3 py-2.5 ${HEAD[v.tier]}`}>
        <h2 className="text-xl">{v.title}</h2>
        <span className="bg-plate-ink px-2 py-0.5 font-mono text-xs font-bold text-[#f2efe6]">
          {count} {count === 1 ? 'REPORT' : 'REPORTS'}
        </span>
      </div>
      <div className="space-y-2 px-3 py-2.5 text-sm">
        <p>
          {v.sentence}
          {count > 0 && lastIncidentDate && ` Last on ${formatDate(lastIncidentDate)}.`}
        </p>
        {categories.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <li key={c}>
                <Tag>
                  {CATEGORY_LABELS[c]} ×{categoryCounts[c]}
                </Tag>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
