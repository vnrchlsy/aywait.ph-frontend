import { describe, expect, it } from 'vitest'
import { manilaToday, reportInputSchema, validateEvidence } from './schemas'

const valid = {
  platform: 'angkas',
  plate: 'qwe 987',
  incidentDate: manilaToday(),
  incidentTime: '',
  categories: ['harassment'],
  area: '',
  summary: 'Driver took a longer route.',
  attested: true,
}

describe('reportInputSchema', () => {
  it('accepts a valid input', () => {
    expect(reportInputSchema.safeParse(valid).success).toBe(true)
  })
  it('rejects 0 categories', () => {
    expect(reportInputSchema.safeParse({ ...valid, categories: [] }).success).toBe(false)
  })
  it('rejects a 501-char summary', () => {
    expect(reportInputSchema.safeParse({ ...valid, summary: 'a'.repeat(501) }).success).toBe(false)
  })
  it('rejects a future date', () => {
    expect(reportInputSchema.safeParse({ ...valid, incidentDate: '2999-01-01' }).success).toBe(false)
  })
  it('rejects a missing attestation', () => {
    expect(reportInputSchema.safeParse({ ...valid, attested: false }).success).toBe(false)
  })
  it('rejects plate AB', () => {
    expect(reportInputSchema.safeParse({ ...valid, plate: 'AB' }).success).toBe(false)
  })
})

describe('validateEvidence', () => {
  it('rejects PDFs', () => {
    expect(validateEvidence({ type: 'application/pdf', size: 1000 })).toBe(
      'Upload a PNG, JPG, WebP or HEIC screenshot',
    )
  })
  it('rejects 6 MB', () => {
    expect(validateEvidence({ type: 'image/png', size: 6 * 1024 * 1024 })).toBe(
      'Screenshot must be 5 MB or smaller',
    )
  })
  it('accepts 1 MB png', () => {
    expect(validateEvidence({ type: 'image/png', size: 1024 * 1024 })).toBeNull()
  })
})
