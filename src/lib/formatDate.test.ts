import { describe, expect, it } from 'vitest'
import { formatReportDate } from './formatDate'

describe('formatReportDate', () => {
  it('shows only the month for harassment, even with other categories', () => {
    expect(formatReportDate('2026-12-01', ['reckless_driving', 'harassment'])).toBe('Dec 2026')
  })
  it('shows the date otherwise', () => {
    expect(formatReportDate('2026-12-08', ['overcharging'])).toBe('Dec 8, 2026')
  })
})
