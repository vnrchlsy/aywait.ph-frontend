import { describe, expect, it } from 'vitest'
import { manilaMonthStartUtc, monthlyCountText, safeMonthlyCountText } from './month'

describe('manilaMonthStartUtc', () => {
  it('returns the Manila month start for a mid-month date', () => {
    expect(manilaMonthStartUtc(new Date('2026-12-09T03:00:00Z'))).toBe('2026-11-30T16:00:00.000Z')
  })
  it('counts 00:30 Manila on the 1st as the new month', () => {
    expect(manilaMonthStartUtc(new Date('2026-11-30T16:30:00Z'))).toBe('2026-11-30T16:00:00.000Z')
  })
  it('keeps the previous month until Manila midnight', () => {
    expect(manilaMonthStartUtc(new Date('2026-11-30T15:30:00Z'))).toBe('2026-10-31T16:00:00.000Z')
  })
})

describe('monthlyCountText', () => {
  it('is null for zero', () => expect(monthlyCountText(0)).toBeNull())
  it('is singular for one', () => expect(monthlyCountText(1)).toBe('1 new report this month'))
  it('is plural otherwise', () => expect(monthlyCountText(42)).toBe('42 new reports this month'))
})

describe('safeMonthlyCountText', () => {
  it('returns the text on success', async () => {
    expect(await safeMonthlyCountText(async () => 3)).toBe('3 new reports this month')
  })
  it('returns null and reports the error on failure, never 0', async () => {
    const seen: unknown[] = []
    const out = await safeMonthlyCountText(async () => { throw new Error('db down') }, (e) => seen.push(e))
    expect(out).toBeNull()
    expect(seen).toHaveLength(1)
  })
})
