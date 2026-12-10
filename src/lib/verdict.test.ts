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
      title: 'Reported',
      sentence: '1 passenger report about this plate passed moderation.',
    })
  })
  it('2 is reported, plural', () => {
    const v = verdictFor(2)
    expect(v.tier).toBe('reported')
    expect(v.sentence).toBe('2 passenger reports about this plate passed moderation.')
  })
  it.each([3, 10])('%i is flagged', (n) => {
    const v = verdictFor(n)
    expect(v.tier).toBe('flagged')
    expect(v.title).toBe('⚠ Flagged')
    expect(v.sentence).toBe(`${n} passenger reports about this plate passed moderation.`)
  })
})
