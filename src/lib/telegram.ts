import 'server-only'
import { notifyEnv } from '@/lib/env'

/** Optional admin alert. No-op without token and chat id; never throws. Logs carry no message text or token. */
export async function notifyTelegram(text: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  const { telegramBotToken, telegramChatId } = notifyEnv()
  if (!telegramBotToken || !telegramChatId) return
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
      method: 'POST',
      signal: AbortSignal.timeout(5000),
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: telegramChatId, text }),
    })
    if (!res.ok) console.error(`Telegram alert failed: HTTP ${res.status}`)
  } catch {
    console.error('Telegram alert failed: request error')
  }
}

/** The link line, or nothing without ADMIN_SITE_URL (a relative path is no use in Telegram). */
function reviewLink(path: string, adminSiteUrl?: string): string[] {
  const base = adminSiteUrl?.trim().replace(/\/+$/, '')
  return base ? [`Review: ${base}${path}`] : []
}

/** Plate and a link to the admin queue only: nothing the passenger wrote or picked, as no one has checked it yet. */
export function reportTelegramText(r: { plate: string; adminSiteUrl?: string }): string {
  return [`New report for plate ${r.plate}`, ...reviewLink('/', r.adminSiteUrl)].join('\n')
}

/**
 * Plate, reason label and a link to the admin Disputes page only: no email, no proof file path.
 */
export function disputeTelegramText(d: { plate: string; reasonLabel: string; adminSiteUrl?: string }): string {
  return [`New dispute for plate ${d.plate}`, `Reason: ${d.reasonLabel}`, ...reviewLink('/reviews', d.adminSiteUrl)].join('\n')
}
