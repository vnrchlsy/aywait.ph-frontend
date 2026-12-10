import { afterEach, describe, expect, it, vi } from 'vitest'
import { notifyEnv, publicEnv, serverEnv, smtpEnv } from './env'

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

describe('smtpEnv', () => {
  function stubSmtp() {
    vi.stubEnv('SMTP_HOST', '127.0.0.1')
    vi.stubEnv('SMTP_PORT', '54325')
    vi.stubEnv('SMTP_USER', '')
    vi.stubEnv('SMTP_PASS', '')
    vi.stubEnv('SMTP_FROM', 'AyWait PH <no-reply@aywait.local>')
  }
  it('returns the settings, with blank auth as undefined', () => {
    stubSmtp()
    expect(smtpEnv()).toEqual({
      host: '127.0.0.1',
      port: 54325,
      user: undefined,
      pass: undefined,
      from: 'AyWait PH <no-reply@aywait.local>',
    })
  })
  it.each(['SMTP_HOST', 'SMTP_PORT', 'SMTP_FROM'])('throws naming %s when it is missing', (name) => {
    stubSmtp()
    vi.stubEnv(name, '')
    expect(() => smtpEnv()).toThrow(`Missing environment variable ${name}`)
  })
})

describe('notifyEnv', () => {
  it('is all undefined when nothing is set', () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '')
    vi.stubEnv('TELEGRAM_CHAT_ID', '')
    vi.stubEnv('ADMIN_SITE_URL', '')
    expect(notifyEnv()).toEqual({ telegramBotToken: undefined, telegramChatId: undefined, adminSiteUrl: undefined })
  })
  it('returns the values when set', () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'tok')
    vi.stubEnv('TELEGRAM_CHAT_ID', '42')
    vi.stubEnv('ADMIN_SITE_URL', 'http://localhost:3001')
    expect(notifyEnv()).toEqual({ telegramBotToken: 'tok', telegramChatId: '42', adminSiteUrl: 'http://localhost:3001' })
  })
})
