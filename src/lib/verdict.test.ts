import { describe, expect, it } from 'vitest'
import { verdictFor } from './verdict'

describe('verdictFor', () => {
  it('0 is none and never calls the driver safe', () => {
    const v = verdictFor(0)
    expect(v.tier).toBe('none')
    expect(v.title).toBe('No reports yet')
    expect(v.sentence).toContain("doesn't mean the driver is safe")
  })
  it('1 is reported, singular', () => {
    expect(verdictFor(1)).toMatchObject({
      tier: 'reported',
      title: '1 report',
      sentence: '1 passenger report about this plate passed moderation.',
    })
  })
  it('2 is reported, plural', () => {
    const v = verdictFor(2)
    expect(v.tier).toBe('reported')
    expect(v.sentence).toBe('2 passenger reports about this plate passed moderation.')
  })
  it.each([3, 10])('%i states the count, never a judgement', (n) => {
    const v = verdictFor(n)
    expect(v.tier).toBe('reported')
    expect(v.title).toBe(`${n} reports`)
    expect(v.sentence).toBe(`${n} passenger reports about this plate passed moderation.`)
  })
  it('says so when every report is from one passenger', () => {
    const v = verdictFor(5, 1)
    expect(v.tier).toBe('reported')
    expect(v.sentence).toBe('5 passenger reports about this plate passed moderation. All from the same passenger.')
  })
  it('says how many sources there are when some repeat', () => {
    expect(verdictFor(4, 3)).toMatchObject({ title: '4 reports', sentence: expect.stringContaining('From 3 different sources.') })
  })
  it('never says "No reports yet" while the only report is under review', () => {
    const v = verdictFor(0, 0, 1)
    expect(v).toMatchObject({ tier: 'none', title: 'Under review' })
    expect(v.sentence).toContain('1 report about this plate is hidden while we review a dispute.')
  })
  it('mentions reports under review next to visible ones', () => {
    expect(verdictFor(1, 1, 2).sentence).toContain('2 more are hidden while we review a dispute.')
  })
})
