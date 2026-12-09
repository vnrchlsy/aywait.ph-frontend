export function formatDate(iso: string): string {
  // incident_date is a plain date; parse as UTC to avoid timezone shifts.
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
