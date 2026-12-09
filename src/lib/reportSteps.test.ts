import { describe, expect, it } from 'vitest'
import { manilaToday } from './schemas'
import { stepForField, validateReportStep } from './reportSteps'

function form(opts: { categories?: boolean; file?: boolean; attested?: boolean; plate?: string; summary?: string } = {}) {
  const { categories = true, file = true, attested = true, plate = 'qwe 987', summary = 'Driver took a longer route.' } = opts
  const fd = new FormData()
  fd.set('platform', 'angkas')
  fd.set('plate', plate)
  fd.set('incidentDate', manilaToday())
  fd.set('incidentTime', '')
  fd.set('area', '')
  fd.set('summary', summary)
  if (attested) fd.set('attested', 'on')
  if (categories) fd.append('categories', 'harassment')
  if (file) fd.set('evidence', new File([new Uint8Array([1, 2, 3])], 'a.png', { type: 'image/png' }))
  return fd
}

describe('validateReportStep', () => {
  it('step 0 flags an empty plate', () => {
    expect(validateReportStep(0, form({ plate: '' }))).toMatchObject({ ok: false, field: 'plate' })
  })
  it('step 0 ignores later-step fields', () => {
    expect(validateReportStep(0, form({ categories: false, summary: '', attested: false, file: false }))).toEqual({ ok: true })
  })
  it('step 1 flags missing categories', () => {
    expect(validateReportStep(1, form({ categories: false }))).toMatchObject({ ok: false, field: 'categories' })
  })
  it('step 2 flags a missing file', () => {
    expect(validateReportStep(2, form({ file: false }))).toMatchObject({
      ok: false,
      field: 'evidence',
      message: 'Attach your booking screenshot',
    })
  })
  it('step 2 flags a missing attestation', () => {
    expect(validateReportStep(2, form({ attested: false }))).toMatchObject({ ok: false, field: 'attested' })
  })
  it('step 2 rejects a non-image file', () => {
    const fd = form()
    fd.set('evidence', new File(['x'], 'doc.pdf', { type: 'application/pdf' }))
    expect(validateReportStep(2, fd)).toMatchObject({ ok: false, field: 'evidence' })
  })
  it('step 2 passes when complete', () => {
    expect(validateReportStep(2, form())).toEqual({ ok: true })
  })
})

describe('stepForField', () => {
  it('maps fields to steps', () => {
    expect(stepForField('summary')).toBe(1)
    expect(stepForField('plate')).toBe(0)
    expect(stepForField(undefined)).toBe(2)
    expect(stepForField('whatever')).toBe(2)
  })
})
