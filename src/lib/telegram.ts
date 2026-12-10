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

/**
 * Plate, reason label and a link to the admin Disputes page only: no email, no proof file path.
 * Without ADMIN_SITE_URL the link line is left out (a relative path is no use in Telegram).
 */
export function disputeTelegramText(d: { plate: string; reasonLabel: string; adminSiteUrl?: string }): string {
  const base = d.adminSiteUrl?.trim().replace(/\/+$/, '')
  return [`New dispute for plate ${d.plate}`, `Reason: ${d.reasonLabel}`, ...(base ? [`Review: ${base}/reviews`] : [])].join('\n')
}
