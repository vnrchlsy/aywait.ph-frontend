export type VerdictTier = 'none' | 'reported'

const plural = (n: number) => (n === 1 ? 'report' : 'reports')

/**
 * The banner states a count and nothing more: AyWait doesn't judge a plate. `sources` is the number of
 * different reporters (a passenger once, each public post once), said out loud when some repeat.
 * `underReview` is reports hidden by an open dispute.
 */
export function verdictFor(
  count: number,
  sources: number = count,
  underReview: number = 0,
): { tier: VerdictTier; title: string; sentence: string } {
  if (count <= 0) {
    if (underReview > 0) {
      return {
        tier: 'none',
        title: 'Under review',
        sentence: `${underReview} ${plural(underReview)} about this plate ${underReview === 1 ? 'is' : 'are'} hidden while we review a dispute. Trust your gut.`,
      }
    }
    return {
      tier: 'none',
      title: 'No reports yet',
      sentence:
        "No passenger reports about this plate. That doesn't mean the driver is safe. Trust your gut.",
    }
  }
  const parts = [`${count} passenger ${plural(count)} about this plate passed moderation.`]
  if (sources < count) {
    parts.push(sources === 1 ? 'All from the same passenger.' : `From ${sources} different sources.`)
  }
  if (underReview > 0) {
    parts.push(`${underReview} more ${underReview === 1 ? 'is' : 'are'} hidden while we review a dispute.`)
  }
  return { tier: 'reported', title: `${count} ${plural(count)}`, sentence: parts.join(' ') }
}
