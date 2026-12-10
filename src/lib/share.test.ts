import { describe, expect, it } from 'vitest'
import { buildShareMessage } from './share'

const at = new Date('2026-12-09T13:41:00Z') // 9:41 PM Manila

describe('buildShareMessage', () => {
  it('includes platform and destination with zero reports', () => {
    expect(
      buildShareMessage({
        plateDisplay: 'ABC 1234',
        plate: 'ABC1234',
        platform: 'angkas',
        destination: 'Ortigas',
        reportCount: 0,
        at,
        siteUrl: 'https://aywait.ph',
      }),
    ).toBe(
      'Sumakay ako sa Angkas, plate ABC 1234, 9:41 PM. Papunta sa Ortigas.\nAyWait: 0 reports. https://aywait.ph/plate/ABC1234',
    )
  })

  it('names Green GSM', () => {
    expect(
      buildShareMessage({ plateDisplay: 'ABC 1234', plate: 'ABC1234', platform: 'green_gsm', reportCount: 0, at, siteUrl: 'https://aywait.ph' }),
    ).toContain('Sumakay ako sa Green GSM, plate ABC 1234')
  })

  it('omits platform and destination when not given, using singular report', () => {
    expect(
      buildShareMessage({
        plateDisplay: 'ABC 1234',
        plate: 'ABC1234',
        reportCount: 1,
        at,
        siteUrl: 'https://aywait.ph',
      }),
    ).toBe('Sumakay ako, plate ABC 1234, 9:41 PM.\nAyWait: 1 report. https://aywait.ph/plate/ABC1234')
  })

  it("treats platform 'other' like no platform", () => {
    expect(
      buildShareMessage({
        plateDisplay: 'ABC 1234',
        plate: 'ABC1234',
        platform: 'other',
        reportCount: 0,
        at,
        siteUrl: 'https://aywait.ph',
      }),
    ).toBe('Sumakay ako, plate ABC 1234, 9:41 PM.\nAyWait: 0 reports. https://aywait.ph/plate/ABC1234')
  })

  it('uses plural reports for counts above one', () => {
    const message = buildShareMessage({
      plateDisplay: 'ABC 1234',
      plate: 'ABC1234',
      reportCount: 2,
      at,
      siteUrl: 'https://aywait.ph',
    })
    expect(message).toContain('AyWait: 2 reports. ')
  })

  it('omits the destination sentence when destination is blank', () => {
    expect(
      buildShareMessage({
        plateDisplay: 'ABC 1234',
        plate: 'ABC1234',
        destination: '   ',
        reportCount: 0,
        at,
        siteUrl: 'https://aywait.ph',
      }),
    ).toBe('Sumakay ako, plate ABC 1234, 9:41 PM.\nAyWait: 0 reports. https://aywait.ph/plate/ABC1234')
  })

  it('trims the destination', () => {
    expect(
      buildShareMessage({
        plateDisplay: 'ABC 1234',
        plate: 'ABC1234',
        destination: '  Ortigas  ',
        reportCount: 0,
        at,
        siteUrl: 'https://aywait.ph',
      }),
    ).toContain(' Papunta sa Ortigas.\n')
  })

  it('does not produce a double slash when siteUrl has a trailing slash', () => {
    expect(
      buildShareMessage({
        plateDisplay: 'ABC 1234',
        plate: 'ABC1234',
        reportCount: 0,
        at,
        siteUrl: 'https://aywait.ph/',
      }),
    ).toBe('Sumakay ako, plate ABC 1234, 9:41 PM.\nAyWait: 0 reports. https://aywait.ph/plate/ABC1234')
  })
})
