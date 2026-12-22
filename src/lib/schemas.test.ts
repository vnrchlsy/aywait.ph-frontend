import { describe, expect, it } from 'vitest'
import { DISPUTE_REASON_LABELS } from './labels'
import {
  disputeCodeSchema,
  disputeEmailSchema,
  disputeSubmitSchema,
  manilaToday,
  oldestReportableDate,
  parseReportForm,
  reportInputSchema,
  validateEvidence,
  validateProof,
} from './schemas'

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
  it('accepts an empty summary', () => {
    expect(reportInputSchema.safeParse({ ...valid, summary: '' }).success).toBe(true)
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
  it('rejects a long plate that is not a 15-digit number', () => {
    expect(reportInputSchema.safeParse({ ...valid, plate: 'A'.repeat(13) }).success).toBe(false)
  })
  it('rejects impossible dates', () => {
    expect(reportInputSchema.safeParse({ ...valid, incidentDate: '2026-02-31' }).success).toBe(false)
  })
  it('rejects dates before 2020', () => {
    expect(reportInputSchema.safeParse({ ...valid, incidentDate: '2019-12-31' }).success).toBe(false)
  })
  it('accepts a ride exactly 18 months ago', () => {
    const oldest = oldestReportableDate(manilaToday())
    expect(reportInputSchema.safeParse({ ...valid, incidentDate: oldest }).success).toBe(true)
  })
  it('rejects a ride more than 18 months ago, since it would never be shown', () => {
    const [y, m, d] = oldestReportableDate(manilaToday()).split('-').map(Number)
    const dayBefore = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10)
    const r = reportInputSchema.safeParse({ ...valid, incidentDate: dayBefore })
    expect(r.success).toBe(false)
    expect(r.error?.issues[0].message).toBe("We only show rides from the last 18 months")
  })
  it('counts 18 months back like Postgres, clamping to the end of the month', () => {
    expect(oldestReportableDate('2026-12-12')).toBe('2025-06-12')
    expect(oldestReportableDate('2026-08-31')).toBe('2025-02-28')
    expect(oldestReportableDate('2025-08-31')).toBe('2024-02-29')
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

describe('DISPUTE_REASON_LABELS', () => {
  it('offers exactly the five dispute reasons with their exact labels', () => {
    expect(DISPUTE_REASON_LABELS).toEqual({
      new_owner: 'Vehicle was recently transferred / new owner or driver',
      wrong_plate: 'Incident did not occur / mistaken plate number',
      cleared_by_platform: 'Matter was investigated and cleared by the TNVS platform',
      unredacted_pii: 'Entry contains unredacted personal information (name, face, or contact details)',
      other: 'Other privacy or accuracy concern',
    })
  })
})

describe('disputeEmailSchema', () => {
  it('trims the email', () => {
    const r = disputeEmailSchema.safeParse({ email: '  Driver@Example.com ' })
    expect(r.success && r.data.email).toBe('Driver@Example.com')
  })
  it('rejects a bad or overlong email', () => {
    expect(disputeEmailSchema.safeParse({ email: 'nope' }).success).toBe(false)
    expect(disputeEmailSchema.safeParse({ email: `${'a'.repeat(250)}@x.co` }).success).toBe(false)
  })
})

describe('disputeCodeSchema', () => {
  const email = 'driver@example.com'
  it('accepts 6 digits, trimmed', () => {
    expect(disputeCodeSchema.safeParse({ email, code: ' 012345 ' }).success).toBe(true)
  })
  it.each(['12345', '1234567', '12345a', '', '12 345'])('rejects %j', (code) => {
    expect(disputeCodeSchema.safeParse({ email, code }).success).toBe(false)
  })
})

describe('disputeSubmitSchema', () => {
  const valid = {
    email: 'driver@example.com',
    plate: 'abc 1234',
    reportId: '0b9a7c55-5a8e-4c2b-9d1e-2f0b8c6d4e3a',
    reason: 'new_owner',
  }
  it('accepts a valid dispute and normalises the plate', () => {
    const r = disputeSubmitSchema.safeParse(valid)
    expect(r.success && r.data.plate).toBe('ABC1234')
  })
  it('details are optional, trimmed and at most 500 characters', () => {
    expect(disputeSubmitSchema.parse(valid).details).toBe('')
    expect(disputeSubmitSchema.parse({ ...valid, details: '  Case 1234 ' }).details).toBe('Case 1234')
    expect(disputeSubmitSchema.safeParse({ ...valid, details: 'x'.repeat(500) }).success).toBe(true)
    const r = disputeSubmitSchema.safeParse({ ...valid, details: 'x'.repeat(501) })
    expect(!r.success && r.error.issues[0].message).toBe('Details must be 500 characters or fewer')
  })
  it.each(Object.keys(DISPUTE_REASON_LABELS))('accepts reason %s', (reason) => {
    expect(disputeSubmitSchema.safeParse({ ...valid, reason }).success).toBe(true)
  })
  it.each(['false_report', 'borrowed_vehicle', 'spam', ''])('rejects reason %j (not offered)', (reason) => {
    const r = disputeSubmitSchema.safeParse({ ...valid, reason })
    expect(r.success).toBe(false)
    expect(!r.success && r.error.issues[0].message).toBe('Choose a reason')
  })
  it('rejects a missing or malformed report id', () => {
    expect(disputeSubmitSchema.safeParse({ ...valid, reportId: '' }).success).toBe(false)
    expect(disputeSubmitSchema.safeParse({ ...valid, reportId: 'not-a-uuid' }).success).toBe(false)
  })
  it('rejects a bad plate', () => {
    expect(disputeSubmitSchema.safeParse({ ...valid, plate: 'AB' }).success).toBe(false)
  })
})

describe('validateProof', () => {
  it('accepts JPEG, PNG and WebP up to 5 MB', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(validateProof({ type, size: 5 * 1024 * 1024 })).toBeNull()
    }
  })
  it('rejects other types, HEIC included', () => {
    for (const type of ['image/heic', 'application/pdf', 'image/svg+xml', '']) {
      expect(validateProof({ type, size: 1000 })).toBe('Upload a JPG, PNG or WebP image')
    }
  })
  it('rejects 6 MB', () => {
    expect(validateProof({ type: 'image/png', size: 6 * 1024 * 1024 })).toBe('Proof photo must be 5 MB or smaller')
  })
})
