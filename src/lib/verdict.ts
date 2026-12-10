export type VerdictTier = 'none' | 'reported' | 'flagged'

export function verdictFor(count: number): { tier: VerdictTier; title: string; sentence: string } {
  if (count <= 0) {
    return {
      tier: 'none',
      title: 'No reports yet',
      sentence:
        "No passenger reports about this plate. That doesn't mean the driver is safe — trust your gut.",
    }
  }
  const sentence = `${count} passenger ${count === 1 ? 'report' : 'reports'} about this plate passed moderation.`
  if (count < 3) return { tier: 'reported', title: 'Reported', sentence }
  return { tier: 'flagged', title: '⚠ Flagged', sentence }
}
