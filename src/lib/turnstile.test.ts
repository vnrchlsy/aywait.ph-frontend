import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { verifyTurnstile } from './turnstile'

beforeEach(() => {
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-secret')
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-service-role')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function stubFetch(impl: () => Promise<unknown>) {
  const fn = vi.fn(impl)
  vi.stubGlobal('fetch', fn)
  return fn
}

describe('verifyTurnstile', () => {
  it('returns true when siteverify succeeds', async () => {
    const fn = stubFetch(async () => ({ json: async () => ({ success: true }) }))
    expect(await verifyTurnstile('tok', '1.2.3.4')).toBe(true)
    const [url, init] = fn.mock.calls[0] as unknown as [string, { method: string; body: URLSearchParams }]
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify')
    expect(init.method).toBe('POST')
    expect(init.body.get('response')).toBe('tok')
    expect(init.body.get('remoteip')).toBe('1.2.3.4')
    expect(init.body.get('secret')).toBe('test-secret')
  })
  it('omits remoteip when no ip is given', async () => {
    const fn = stubFetch(async () => ({ json: async () => ({ success: true }) }))
    await verifyTurnstile('tok')
    const [, init] = fn.mock.calls[0] as unknown as [string, { body: URLSearchParams }]
    expect(init.body.has('remoteip')).toBe(false)
  })
  it('returns false when siteverify fails', async () => {
    stubFetch(async () => ({ json: async () => ({ success: false }) }))
    expect(await verifyTurnstile('tok')).toBe(false)
  })
  it('returns false when fetch throws', async () => {
    stubFetch(async () => {
      throw new Error('network')
    })
    expect(await verifyTurnstile('tok')).toBe(false)
  })
})
