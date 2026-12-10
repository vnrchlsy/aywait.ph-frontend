import { beforeEach, describe, expect, it, vi } from 'vitest'

// submitDispute with fake Supabase clients: proves the proof is never stored before the code
// and plate checks pass, and that a failed or ambiguous upload is cleaned up.

vi.mock('server-only', () => ({}))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('next/server', () => ({ after: vi.fn() }))
vi.mock('@/lib/mailer', () => ({ sendMail: vi.fn(), disputeCodeEmail: vi.fn() }))
vi.mock('@/lib/turnstile', () => ({ verifyTurnstile: vi.fn() }))
vi.mock('@/lib/telegram', () => ({ notifyTelegram: vi.fn(), disputeTelegramText: vi.fn(() => '') }))

type Result = { data: unknown; error: unknown }
const results: Record<string, Result> = {}
const upload = vi.fn<(path: string, ...rest: unknown[]) => Promise<{ error: unknown }>>()
const remove = vi.fn<(paths: string[]) => Promise<{ error: unknown }>>()
const rpc = vi.fn<(fn: string, args: Record<string, unknown>) => Promise<{ error: unknown }>>()

function builder(table: string): object {
  const b: object = new Proxy(
    {},
    {
      get(_t, prop) {
        if (prop === 'then') {
          return (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) =>
            Promise.resolve(results[table] ?? { data: [], error: null }).then(res, rej)
        }
        return () => b
      },
    },
  )
  return b
}

vi.mock('@/lib/supabase/admin', () => ({
  createAdminSupabase: () => ({
    from: (t: string) => builder(t),
    rpc: (fn: string, args: Record<string, unknown>) => rpc(fn, args),
    storage: { from: () => ({ upload: (p: string, ...r: unknown[]) => upload(p, ...r), remove: (p: string[]) => remove(p) }) },
  }),
}))
vi.mock('@/lib/supabase/server', () => ({
  createServerSupabase: async () => ({ from: (t: string) => builder(t) }),
}))

import { submitDispute } from './actions'

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])

function form(withProof = true) {
  const fd = new FormData()
  fd.set('email', 'driver@example.com')
  fd.set('plate', 'ABC1234')
  fd.set('report', '0b9a7c55-5a8e-4c2b-9d1e-2f0b8c6d4e3a')
  fd.set('reason', 'new_owner')
  if (withProof) fd.set('proof', new File([PNG], 'proof.png', { type: 'image/png' }))
  return fd
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  for (const k of Object.keys(results)) delete results[k]
  results.public_reports = { data: { id: 'r1' }, error: null }
  results.dispute_codes = { data: [{ id: 'c1' }], error: null }
  results.review_requests = { data: [], error: null }
  upload.mockReset().mockResolvedValue({ error: null })
  remove.mockReset().mockResolvedValue({ error: null })
  rpc.mockReset().mockResolvedValue({ error: null })
})

describe('submitDispute', () => {
  it('stores nothing and calls nothing when no code is confirmed', async () => {
    results.dispute_codes = { data: [], error: null }
    expect(await submitDispute(form())).toEqual({
      ok: false,
      error: 'Confirm the code we emailed you first.',
      field: 'code',
    })
    expect(upload).not.toHaveBeenCalled()
    expect(rpc).not.toHaveBeenCalled()
  })

  it.each([
    ['open', 'dispute_active', 'This plate already has a dispute in review.'],
    ['kept', 'dispute_recent', 'A dispute for this plate was filed in the last 30 days.'],
  ])('stores nothing when the plate is blocked (%s → %s)', async (status, _token, message) => {
    results.review_requests = { data: [{ status }], error: null }
    expect(await submitDispute(form())).toEqual({ ok: false, error: message })
    expect(upload).not.toHaveBeenCalled()
    expect(rpc).not.toHaveBeenCalled()
  })

  it('removes the object when the upload reports an error (it may have been written)', async () => {
    upload.mockResolvedValue({ error: { message: 'timeout' } })
    const res = await submitDispute(form())
    expect(res).toMatchObject({ ok: false, field: 'proof' })
    expect(remove).toHaveBeenCalledTimes(1)
    expect(remove).toHaveBeenCalledWith([upload.mock.calls[0][0]])
    expect(rpc).not.toHaveBeenCalled()
  })

  it('removes the object when the database refuses after the upload', async () => {
    rpc.mockResolvedValue({ error: { message: 'dispute_active' } })
    expect(await submitDispute(form())).toMatchObject({ ok: false, error: 'This plate already has a dispute in review.' })
    expect(upload).toHaveBeenCalledTimes(1)
    expect(remove).toHaveBeenCalledWith([upload.mock.calls[0][0]])
  })

  it('passes the details on (line breaks as one character) and leaves them out when blank', async () => {
    const fd = form(false)
    fd.set('details', ' Case 1234\r\nclosed ')
    expect(await submitDispute(fd)).toEqual({ ok: true })
    expect(rpc.mock.calls[0][1]).toMatchObject({ p_message: 'Case 1234\nclosed' })
    const blank = form(false)
    blank.set('details', '   ')
    await submitDispute(blank)
    expect(rpc.mock.calls[1][1]).not.toHaveProperty('p_message')
  })

  it('uploads once, then saves with that path, and keeps it', async () => {
    expect(await submitDispute(form())).toEqual({ ok: true })
    expect(upload).toHaveBeenCalledTimes(1)
    const path = upload.mock.calls[0][0]
    expect(path).toMatch(/^[0-9a-f-]{36}\.png$/)
    expect(rpc).toHaveBeenCalledWith('submit_dispute', expect.objectContaining({ p_proof_path: path }))
    expect(remove).not.toHaveBeenCalled()
  })

  it('without a proof still runs the checks and never touches storage', async () => {
    results.dispute_codes = { data: [], error: null }
    expect(await submitDispute(form(false))).toMatchObject({ ok: false, field: 'code' })
    results.dispute_codes = { data: [{ id: 'c1' }], error: null }
    expect(await submitDispute(form(false))).toEqual({ ok: true })
    expect(upload).not.toHaveBeenCalled()
  })
})
