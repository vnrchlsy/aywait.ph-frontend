const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000

/** ISO UTC timestamp of 00:00 Manila on the 1st of the current Manila month. */
export function manilaMonthStartUtc(now: Date = new Date()): string {
  const manila = new Date(now.getTime() + MANILA_OFFSET_MS)
  const startUtcMs = Date.UTC(manila.getUTCFullYear(), manila.getUTCMonth(), 1) - MANILA_OFFSET_MS
  return new Date(startUtcMs).toISOString()
}

export function monthlyCountText(n: number): string | null {
  if (n <= 0) return null
  return n === 1 ? '1 new report this month' : `${n} new reports this month`
}

/** Optional count: any failure yields null (render nothing), never a misleading 0. */
export async function safeMonthlyCountText(
  getCount: () => Promise<number>,
  onError: (e: unknown) => void = () => {},
): Promise<string | null> {
  try {
    return monthlyCountText(await getCount())
  } catch (e) {
    onError(e)
    return null
  }
}
