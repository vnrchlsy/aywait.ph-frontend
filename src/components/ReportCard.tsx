import Link from 'next/link'
import { CATEGORY_LABELS, PLATFORM_LABELS, SOURCE_LABELS } from '@/lib/labels'
import type { PublicReport } from '@/lib/queries'

export function formatDate(iso: string): string {
  // incident_date is a plain date; parse as UTC to avoid timezone shifts.
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${suffix}`
}

export default function ReportCard({ report }: { report: PublicReport }) {
  const showLink = report.source_url?.startsWith('https://')
  return (
    <article className="space-y-2 rounded-lg border border-slate-200 p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-slate-900 px-2 py-0.5 font-medium text-white">
          {SOURCE_LABELS[report.source_type]}
        </span>
        <span className="text-slate-600">{PLATFORM_LABELS[report.platform]}</span>
      </div>
      <p className="text-sm text-slate-600">
        {formatDate(report.incident_date)}
        {report.incident_time && ` · ${formatTime(report.incident_time)}`}
        {report.area && ` · ${report.area}`}
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {report.categories.map((c) => (
          <li key={c} className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
            {CATEGORY_LABELS[c]}
          </li>
        ))}
      </ul>
      <p className="whitespace-pre-wrap text-slate-900">{report.summary}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {showLink && (
          <a
            href={report.source_url!}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="font-medium text-amber-700 underline"
          >
            View post
          </a>
        )}
        <Link href={`/review?plate=${report.plate}&report=${report.id}`} className="text-slate-600 underline">
          Request a review of this report
        </Link>
      </div>
    </article>
  )
}
