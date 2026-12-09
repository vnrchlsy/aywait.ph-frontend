import Link from 'next/link'
import { Card, SourceLabel, Tag } from '@/components/ui'
import { CATEGORY_LABELS, PLATFORM_LABELS } from '@/lib/labels'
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
    <Card className="space-y-2">
      <article className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <SourceLabel source={report.source_type} />
          <span className="text-muted">{PLATFORM_LABELS[report.platform]}</span>
        </div>
        <p className="text-sm text-muted">
          {formatDate(report.incident_date)}
          {report.incident_time && ` · ${formatTime(report.incident_time)}`}
          {report.area && ` · ${report.area}`}
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {report.categories.map((c) => (
            <li key={c}>
              <Tag>{CATEGORY_LABELS[c]}</Tag>
            </li>
          ))}
        </ul>
        <p className="whitespace-pre-wrap break-words text-ink">{report.summary}</p>
        <div className="flex flex-wrap gap-x-4 text-sm">
          {showLink && (
            <a
              href={report.source_url!}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex min-h-11 items-center font-bold text-blue underline"
            >
              View post
            </a>
          )}
          <Link
            href={`/review?plate=${report.plate}&report=${report.id}`}
            className="inline-flex min-h-11 items-center text-muted underline"
          >
            Request a review of this report
          </Link>
        </div>
      </article>
    </Card>
  )
}
