import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { disputeTelegramText, notifyTelegram, reportTelegramText } from './telegram'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('notifyTelegram', () => {
  it('calls nothing when token and chat are unset', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '')
    vi.stubEnv('TELEGRAM_CHAT_ID', '')
    const f = vi.fn()
    await notifyTelegram('hi', f as unknown as typeof fetch)
    expect(f).not.toHaveBeenCalled()
  })

  it('calls nothing when only one of token and chat is set', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'tok')
    vi.stubEnv('TELEGRAM_CHAT_ID', '')
    const f = vi.fn()
    await notifyTelegram('hi', f as unknown as typeof fetch)
    expect(f).not.toHaveBeenCalled()
  })

  it('posts once to sendMessage with the chat id and text', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'tok')
    vi.stubEnv('TELEGRAM_CHAT_ID', '42')
    const f = vi.fn().mockResolvedValue({ ok: true })
    await notifyTelegram('hi', f as unknown as typeof fetch)
    expect(f).toHaveBeenCalledTimes(1)
    const [url, init] = f.mock.calls[0]
    expect(url).toBe('https://api.telegram.org/bottok/sendMessage')
    expect(init.signal).toBeInstanceOf(AbortSignal)
    expect(JSON.parse(init.body)).toEqual({ chat_id: '42', text: 'hi' })
  })

  it('resolves and logs without the message text when fetch rejects', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'tok')
    vi.stubEnv('TELEGRAM_CHAT_ID', '42')
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const f = vi.fn().mockRejectedValue(new Error('network down'))
    await expect(notifyTelegram('secret-text', f as unknown as typeof fetch)).resolves.toBeUndefined()
    expect(err).toHaveBeenCalled()
    expect(JSON.stringify(err.mock.calls)).not.toContain('secret-text')
    expect(JSON.stringify(err.mock.calls)).not.toContain('tok')
  })

  it('resolves and logs when Telegram answers non-2xx', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'tok')
    vi.stubEnv('TELEGRAM_CHAT_ID', '42')
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const f = vi.fn().mockResolvedValue({ ok: false, status: 400 })
    await expect(notifyTelegram('hi', f as unknown as typeof fetch)).resolves.toBeUndefined()
    expect(err).toHaveBeenCalled()
  })
})

describe('disputeTelegramText', () => {
  it('carries plate, reason and the admin Disputes link, and no email or file path', () => {
    const t = disputeTelegramText({ plate: 'ABC 1234', reasonLabel: 'Incorrect plate number / mistaken identity', adminSiteUrl: 'http://localhost:3001' })
    expect(t).toBe('New dispute for plate ABC 1234\nReason: Incorrect plate number / mistaken identity\nReview: http://localhost:3001/reviews')
    expect(t).not.toMatch(/@/)
  })

  it('does not double the slash when the admin URL ends with one', () => {
    const t = disputeTelegramText({ plate: 'ABC 1234', reasonLabel: 'r', adminSiteUrl: 'https://admin.aywait.ph/' })
    expect(t).toContain('Review: https://admin.aywait.ph/reviews')
  })

  it('omits the link line when ADMIN_SITE_URL is unset, instead of sending a relative /reviews', () => {
    for (const adminSiteUrl of [undefined, '', '   ']) {
      const t = disputeTelegramText({ plate: 'ABC 1234', reasonLabel: 'r', adminSiteUrl })
      expect(t).toBe('New dispute for plate ABC 1234\nReason: r')
      expect(t).not.toContain('/reviews')
    }
  })
})

describe('reportTelegramText', () => {
  it('carries only the plate and the admin queue link', () => {
    expect(reportTelegramText({ plate: 'ABC 1234', adminSiteUrl: 'https://admin.aywait.ph/' })).toBe(
      'New report for plate ABC 1234\nReview: https://admin.aywait.ph/',
    )
  })

  it('omits the link line when ADMIN_SITE_URL is unset', () => {
    expect(reportTelegramText({ plate: 'ABC 1234' })).toBe('New report for plate ABC 1234')
  })
})
