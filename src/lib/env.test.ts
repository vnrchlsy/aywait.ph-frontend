import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicEnv, serverEnv } from './env'

afterEach(() => vi.unstubAllEnvs())

function stubPublic() {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon')
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'http://localhost:3000')
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'site')
}

describe('publicEnv', () => {
  it('returns the public values', () => {
    stubPublic()
    expect(publicEnv()).toEqual({
      supabaseUrl: 'http://127.0.0.1:54321',
      supabaseAnonKey: 'anon',
      siteUrl: 'http://localhost:3000',
      turnstileSiteKey: 'site',
    })
  })
  it.each(['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SITE_URL', 'NEXT_PUBLIC_TURNSTILE_SITE_KEY'])(
    'throws naming %s when it is missing',
    (name) => {
      stubPublic()
      vi.stubEnv(name, '')
      expect(() => publicEnv()).toThrow(`Missing environment variable ${name}`)
    },
  )
})

describe('serverEnv', () => {
  it('returns the server values', () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service')
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret')
    expect(serverEnv()).toEqual({ supabaseServiceRoleKey: 'service', turnstileSecretKey: 'secret' })
  })
  it.each(['SUPABASE_SERVICE_ROLE_KEY', 'TURNSTILE_SECRET_KEY'])('throws naming %s when it is missing', (name) => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service')
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret')
    vi.stubEnv(name, '')
    expect(() => serverEnv()).toThrow(`Missing environment variable ${name}`)
  })
})
