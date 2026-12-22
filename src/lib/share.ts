import { PLATFORM_LABELS, type Platform } from './labels'

export type ShareMessageOptions = {
  plateDisplay: string
  plate: string
  platform?: Platform
  destination?: string
  reportCount: number
  underReview?: number
  at: Date
  siteUrl: string
}

const timeFormatter = new Intl.DateTimeFormat('en-PH', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Manila',
})

// Intl may emit a narrow no-break space (U+202F) and lowercase am/pm; normalize both.
function formatManilaTime(at: Date): string {
  return timeFormatter.format(at).replace(/\s/g, ' ').toUpperCase()
}

export function buildShareMessage(o: ShareMessageOptions): string {
  const time = formatManilaTime(o.at)
  const destination = o.destination?.trim()
  // 'other' has no meaningful name in the sentence, so it reads as "no platform".
  const subject =
    o.platform && o.platform !== 'other'
      ? `Sumakay ako sa ${PLATFORM_LABELS[o.platform]}`
      : 'Sumakay ako'
  const destinationPart = destination ? ` Papunta sa ${destination}.` : ''
  const line1 = `${subject}, plate ${o.plateDisplay}, ${time}.${destinationPart}`
  const reportWord = o.reportCount === 1 ? 'report' : 'reports'
  const siteUrl = o.siteUrl.replace(/\/+$/, '')
  const review = o.underReview ? `, ${o.underReview} under review` : ''
  const line2 = `AyWait: ${o.reportCount} ${reportWord}${review}. ${siteUrl}/plate/${o.plate}`
  return `${line1}\n${line2}`
}
