import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { cleanupProofOnError, disputeErrorMessage, hashCode, newCode, precheckDispute, sniffProofType } from './disputes'
import { REPORT_NOT_FOUND } from './schemas'

describe('hashCode', () => {
  it('is a deterministic 64-char hex sha256', () => {
    expect(hashCode('123456')).toMatch(/^[0-9a-f]{64}$/)
    expect(hashCode('123456')).toBe(hashCode('123456'))
    expect(hashCode('123456')).not.toBe(hashCode('123457'))
    // Known SHA-256 of "123456".
    expect(hashCode('123456')).toBe('8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92')
  })
})

describe('newCode', () => {
  it('is always exactly 6 digits', () => {
    for (let i = 0; i < 2000; i++) expect(newCode()).toMatch(/^\d{6}$/)
  })
  it('zero-pads small numbers', async () => {
    vi.resetModules()
    vi.doMock('node:crypto', async (orig) => ({ ...(await orig<typeof import('node:crypto')>()), randomInt: () => 42 }))
    const { newCode: padded } = await import('./disputes')
    expect(padded()).toBe('000042')
    vi.doUnmock('node:crypto')
    vi.resetModules()
  })
})

describe('disputeErrorMessage', () => {
  it.each([
    ['dispute_active', 'This plate already has a dispute in review.'],
    ['dispute_recent', 'This report was already disputed in the last 30 days. If you have new information, email hello@aywait.ph.'],
    ['code_not_verified', 'Confirm the code we emailed you first.'],
    ['report_not_disputable', REPORT_NOT_FOUND],
    ['rate_limited', "You've sent 3 disputes today. Try again tomorrow."],
    ['code_rate_limited', 'Too many codes requested. Try again in an hour.'],
    ['invalid_reason', "Couldn't send your dispute. Try again."],
    ['something else entirely', "Couldn't send your dispute. Try again."],
    ['', "Couldn't send your dispute. Try again."],
  ])('%s → %s', (token, message) => {
    expect(disputeErrorMessage(token)).toBe(message)
  })
  it('does not confuse rate_limited with code_rate_limited', () => {
    expect(disputeErrorMessage('code_rate_limited')).not.toBe(disputeErrorMessage('rate_limited'))
  })
})

describe('cleanupProofOnError', () => {
  function fakeStorage(remove: (paths: string[]) => Promise<{ error: unknown }>) {
    const removeSpy = vi.fn(remove)
    const from = vi.fn(() => ({ remove: removeSpy }))
    return { storage: { from }, from, remove: removeSpy }
  }

  it('removes the uploaded object once from the dispute-proof bucket', async () => {
    const f = fakeStorage(async () => ({ error: null }))
    await cleanupProofOnError(f.storage, 'abc.png')
    expect(f.from).toHaveBeenCalledWith('dispute-proof')
    expect(f.remove).toHaveBeenCalledTimes(1)
    expect(f.remove).toHaveBeenCalledWith(['abc.png'])
  })

  it('does nothing when there was no upload', async () => {
    const f = fakeStorage(async () => ({ error: null }))
    await cleanupProofOnError(f.storage, null)
    expect(f.remove).not.toHaveBeenCalled()
  })

  it('never throws, even when removal fails or rejects', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failed = fakeStorage(async () => ({ error: { message: 'nope' } }))
    await expect(cleanupProofOnError(failed.storage, 'a.png')).resolves.toBeUndefined()
    const rejected = fakeStorage(async () => {
      throw new Error('network')
    })
    await expect(cleanupProofOnError(rejected.storage, 'b.png')).resolves.toBeUndefined()
    expect(rejected.remove).toHaveBeenCalledTimes(1)
    // The log names no path (it could be guessed back to a person's upload).
    expect(err.mock.calls.flat().join(' ')).not.toMatch(/[ab]\.png/)
    err.mockRestore()
  })
})

describe('sniffProofType', () => {
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]
  const jpg = [0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]
  const webp = [...'RIFF'].map((c) => c.charCodeAt(0)).concat([1, 2, 3, 4], [...'WEBP'].map((c) => c.charCodeAt(0)))
  it.each([
    ['png', png, 'image/png'],
    ['jpeg', jpg, 'image/jpeg'],
    ['webp', webp, 'image/webp'],
  ])('recognises %s by its magic bytes', (_n, bytes, type) => {
    expect(sniffProofType(new Uint8Array(bytes))).toBe(type)
  })
  it('rejects anything else, whatever it claims to be', () => {
    expect(sniffProofType(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeNull()
    expect(sniffProofType(new TextEncoder().encode('%PDF-1.7 ...'))).toBeNull()
    expect(sniffProofType(new Uint8Array([...'RIFF'].map((c) => c.charCodeAt(0)).concat([0, 0, 0, 0], [...'WAVE'].map((c) => c.charCodeAt(0)))))).toBeNull()
    expect(sniffProofType(new Uint8Array([0x89, 0x50]))).toBeNull()
    expect(sniffProofType(new Uint8Array())).toBeNull()
  })
})

// A PostgREST-style query builder fake: every filter call is recorded and returns the builder;
// awaiting it yields the result configured for its table.
function fakeDb(results: Record<string, { data: unknown; error: unknown }>) {
  const calls: Record<string, unknown[][]> = {}
  const from = vi.fn((table: string) => {
    calls[table] = []
    const b: object = new Proxy(
      {},
      {
        get(_t, prop) {
          if (prop === 'then') {
            return (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) =>
              Promise.resolve(results[table] ?? { data: [], error: null }).then(res, rej)
          }
          return (...args: unknown[]) => {
            calls[table].push([prop, ...args])
            return b
          }
        },
      },
    )
    return b
  })
  return { db: { from } as never, from, calls }
}

describe('precheckDispute', () => {
  const now = new Date('2026-12-09T12:00:00.000Z')
  const ok = { data: [{ id: 'c1' }], error: null }

  it('refuses without a code confirmed in the last 30 minutes, before looking at the plate', async () => {
    const f = fakeDb({ dispute_codes: { data: [], error: null } })
    expect(await precheckDispute(f.db, '  Driver@Example.COM ', 'ABC1234', 'r1', now)).toBe('code_not_verified')
    expect(f.calls.dispute_codes).toEqual(
      expect.arrayContaining([
        ['eq', 'email', 'driver@example.com'],
        ['is', 'used_at', null],
        ['gt', 'verified_at', '2026-12-09T11:30:00.000Z'],
      ]),
    )
    expect(f.from).not.toHaveBeenCalledWith('review_requests')
  })

  it('refuses when the plate has an open dispute', async () => {
    const f = fakeDb({ dispute_codes: ok, review_requests: { data: [{ status: 'kept' }, { status: 'open' }], error: null } })
    expect(await precheckDispute(f.db, 'd@x.co', 'ABC1234', 'r1', now)).toBe('dispute_active')
    expect(f.calls.review_requests).toEqual(
      expect.arrayContaining([
        ['eq', 'plate', 'ABC1234'],
        ['not', 'report_id', 'is', null],
        ['or', 'status.eq.open,created_at.gt."2026-11-09T12:00:00.000Z"'],
      ]),
    )
  })

  it('refuses when this report was disputed in the last 30 days', async () => {
    const f = fakeDb({ dispute_codes: ok, review_requests: { data: [{ status: 'removed', report_id: 'r1' }], error: null } })
    expect(await precheckDispute(f.db, 'd@x.co', 'ABC1234', 'r1', now)).toBe('dispute_recent')
  })

  it('a settled dispute on another report of the plate does not block this one', async () => {
    const f = fakeDb({ dispute_codes: ok, review_requests: { data: [{ status: 'kept', report_id: 'r2' }], error: null } })
    expect(await precheckDispute(f.db, 'd@x.co', 'ABC1234', 'r1', now)).toBeNull()
  })

  it('passes when the code is confirmed and the plate is free', async () => {
    const f = fakeDb({ dispute_codes: ok, review_requests: { data: [], error: null } })
    expect(await precheckDispute(f.db, 'd@x.co', 'ABC1234', 'r1', now)).toBeNull()
  })

  it('reports a database error as db_error (mapped to the generic message)', async () => {
    const err = { message: 'boom', code: 'XX000' }
    expect(await precheckDispute(fakeDb({ dispute_codes: { data: null, error: err } }).db, 'd@x.co', 'ABC1234', 'r1', now)).toBe('db_error')
    expect(
      await precheckDispute(fakeDb({ dispute_codes: ok, review_requests: { data: null, error: err } }).db, 'd@x.co', 'ABC1234', 'r1', now),
    ).toBe('db_error')
    expect(disputeErrorMessage('db_error')).toBe("Couldn't send your dispute. Try again.")
  })
})
