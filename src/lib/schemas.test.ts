import { describe, expect, it } from 'vitest'
import { manilaToday, parseReportForm, reportInputSchema, reviewRequestSchema, validateEvidence } from './schemas'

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
  it('rejects a plate longer than 12 chars', () => {
    expect(reportInputSchema.safeParse({ ...valid, plate: 'A'.repeat(13) }).success).toBe(false)
  })
  it('rejects impossible dates', () => {
    expect(reportInputSchema.safeParse({ ...valid, incidentDate: '2026-02-31' }).success).toBe(false)
  })
  it('rejects dates before 2020', () => {
    expect(reportInputSchema.safeParse({ ...valid, incidentDate: '2019-12-31' }).success).toBe(false)
  })
  it('rejects plate AB', () => {
    expect(reportInputSchema.safeParse({ ...valid, plate: 'AB' }).success).toBe(false)
  })
})

describe('parseReportForm', () => {
  function form(overrides: Record<string, string | null> = {}) {
    const fd = new FormData()
    const fields: Record<string, string | null> = {
      platform: 'angkas',
      plate: 'qwe 987',
      incidentDate: manilaToday(),
      incidentTime: '',
      area: '',
      summary: 'Driver took a longer route.',
      attested: 'on',
      ...overrides,
    }
    for (const [k, v] of Object.entries(fields)) if (v !== null) fd.set(k, v)
    fd.append('categories', 'harassment')
    fd.append('categories', 'route_deviation')
    return fd
  }
  it('parses the report form fields', () => {
    const r = parseReportForm(form())
    expect(r.success && r.data.categories).toEqual(['harassment', 'route_deviation'])
  })
  it('reports the first failing field', () => {
    const r = parseReportForm(form({ attested: null }))
    expect(r.success).toBe(false)
    expect(!r.success && r.error.issues[0].path[0]).toBe('attested')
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

describe('reviewRequestSchema', () => {
  const valid = {
    plate: 'ABC1234',
    reason: 'wrong_plate',
    message: 'This is not my plate.',
    contactEmail: 'driver@example.com',
  }
  it('accepts a valid request', () => {
    expect(reviewRequestSchema.safeParse(valid).success).toBe(true)
  })
  it('trims surrounding whitespace from the email', () => {
    const r = reviewRequestSchema.safeParse({ ...valid, contactEmail: '  driver@example.com ' })
    expect(r.success && r.data.contactEmail).toBe('driver@example.com')
  })
  it('rejects a bad email', () => {
    expect(reviewRequestSchema.safeParse({ ...valid, contactEmail: 'nope' }).success).toBe(false)
  })
  it('rejects a 1001-char message', () => {
    expect(reviewRequestSchema.safeParse({ ...valid, message: 'a'.repeat(1001) }).success).toBe(false)
  })
  it('rejects an empty message and an unknown reason', () => {
    expect(reviewRequestSchema.safeParse({ ...valid, message: '  ' }).success).toBe(false)
    expect(reviewRequestSchema.safeParse({ ...valid, reason: 'spam' }).success).toBe(false)
  })
})
