import { beforeEach, describe, expect, it, vi } from 'vitest'

// submitReport with fake Supabase clients: who gets alerted and when, and that proof can't be reused.

vi.mock('server-only', () => ({}))

const { notifyTelegram, pending } = vi.hoisted(() => ({
  notifyTelegram: vi.fn<(text: string) => Promise<void>>(async () => {}),
  pending: [] as (() => unknown)[],
}))
vi.mock('next/server', () => ({ after: (fn: () => unknown) => void pending.push(fn) }))
vi.mock('@/lib/telegram', async (original) => ({ ...(await original<object>()), notifyTelegram }))

const USER = '00000000-0000-0000-0000-0000000000a1'
const FILE = '0b9a7c55-5a8e-4c2b-9d1e-2f0b8c6d4e3a.png'
let usedRows: { id: string }[]
let insertError: { message: string } | null
const insert = vi.fn(async () => ({ error: insertError }))
const remove = vi.fn(async () => ({ error: null }))

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabase: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: USER } } }) },
    from: () => ({ insert, select: () => ({ eq: () => ({ limit: async () => ({ data: usedRows, error: null }) }) }) }),
  }),
}))
vi.mock('@/lib/supabase/admin', () => ({
  createAdminSupabase: () => ({
    storage: { from: () => ({ list: async () => ({ data: [{ name: FILE }], error: null }), remove }) },
  }),
}))

import { manilaToday } from '@/lib/schemas'
import { submitReport } from './actions'

function form() {
  const fd = new FormData()
  fd.set('plate', 'abc 1234')
  fd.set('platform', 'grab')
  fd.set('incidentDate', manilaToday())
  fd.append('categories', 'harassment')
  fd.set('summary', 'private words')
  fd.set('area', 'Pasig')
  fd.set('attested', 'on')
  fd.set('evidence_path', `${USER}/${FILE}`)
  return fd
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubEnv('ADMIN_SITE_URL', 'https://admin.aywait.ph')
  usedRows = []
  insertError = null
  pending.length = 0
  for (const m of [insert, remove, notifyTelegram]) m.mockClear()
})

describe('submitReport', () => {
  it('alerts the moderators after a saved report, with the plate and queue link only', async () => {
    expect(await submitReport(form())).toEqual({ ok: true })
    expect(notifyTelegram).not.toHaveBeenCalled() // only after the response
    for (const fn of pending) await fn()
    expect(notifyTelegram.mock.calls).toEqual([['New report for plate ABC 1234\nReview: https://admin.aywait.ph/']])
  })

  it('sends no alert when the report is not saved', async () => {
    insertError = { message: 'rate_limited' }
    expect((await submitReport(form())).ok).toBe(false)
    expect(pending).toHaveLength(0)
    expect(remove).toHaveBeenCalled()
  })

  it('refuses a screenshot that already backs another report, and keeps the file', async () => {
    usedRows = [{ id: 'r1' }]
    expect(await submitReport(form())).toMatchObject({ ok: false, field: 'evidence' })
    expect(insert).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
  })
})
