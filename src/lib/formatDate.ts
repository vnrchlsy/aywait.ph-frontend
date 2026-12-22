/** "Dec 2026". */
export function formatMonth(iso: string): string {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
}

/** A public report's date: harassment reports carry only the month, so the rider can't tell who reported. */
export function formatReportDate(iso: string, categories: readonly string[]): string {
  return categories.includes('harassment') ? formatMonth(iso) : formatDate(iso)
}

export function formatDate(iso: string): string {
  // incident_date is a plain date; parse as UTC to avoid timezone shifts.
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
