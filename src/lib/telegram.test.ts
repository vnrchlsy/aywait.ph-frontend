import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { disputeTelegramText, notifyTelegram } from './telegram'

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
  it('carries plate, reason and admin link, and no email or file path', () => {
    const t = disputeTelegramText({ plate: 'ABC 1234', reasonLabel: 'Incorrect plate number / mistaken identity', adminUrl: 'http://localhost:3001/disputes/abc' })
    expect(t).toContain('ABC 1234')
    expect(t).toContain('Incorrect plate number / mistaken identity')
    expect(t).toContain('http://localhost:3001/disputes/abc')
    expect(t).not.toMatch(/@/)
  })
})
