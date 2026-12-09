import { z } from 'zod'
import { normalizePlate } from '@/lib/plate'
import { CATEGORY_LABELS, PLATFORM_LABELS } from '@/lib/labels'

const platforms = Object.keys(PLATFORM_LABELS) as [keyof typeof PLATFORM_LABELS, ...(keyof typeof PLATFORM_LABELS)[]]
const categories = Object.keys(CATEGORY_LABELS) as [keyof typeof CATEGORY_LABELS, ...(keyof typeof CATEGORY_LABELS)[]]

export function manilaToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export const reportInputSchema = z.object({
  platform: z.enum(platforms, { error: 'Choose the app you booked with' }),
  plate: z
    .string()
    .refine((v) => normalizePlate(v) !== null, { error: 'Enter a valid plate number' }),
  incidentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Enter the date of the ride' })
    .refine((v) => v <= manilaToday(), { error: "Date can't be in the future" }),
  incidentTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, { error: 'Enter a valid time' })
    .or(z.literal(''))
    .nullish(),
  categories: z.array(z.enum(categories)).min(1, { error: 'Choose at least one category' }),
  area: z.string().trim().max(80, { error: 'Area must be 80 characters or fewer' }).nullish(),
  summary: z
    .string()
    .trim()
    .min(1, { error: 'Describe what happened' })
    .max(500, { error: 'Summary must be 500 characters or fewer' }),
  attested: z.literal(true, { error: 'Confirm that this report is true' }),
})

export type ReportInput = z.infer<typeof reportInputSchema>

export const EVIDENCE_MAX_BYTES = 5 * 1024 * 1024
export const EVIDENCE_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/heic': 'heic',
}

export function validateEvidence(file: { type: string; size: number }): string | null {
  if (!(file.type in EVIDENCE_TYPES)) return 'Upload a PNG, JPG, WebP or HEIC screenshot'
  if (file.size > EVIDENCE_MAX_BYTES) return 'Screenshot must be 5 MB or smaller'
  return null
}

export const REVIEW_REASON_LABELS = {
  wrong_plate: 'Wrong plate',
  false_report: 'The report is false',
  other: 'Other',
} as const
export type ReviewReason = keyof typeof REVIEW_REASON_LABELS

const reviewReasons = Object.keys(REVIEW_REASON_LABELS) as [ReviewReason, ...ReviewReason[]]

export const reviewRequestSchema = z.object({
  plate: z
    .string()
    .refine((v) => normalizePlate(v) !== null, { error: 'Enter a valid plate number' }),
  reportId: z.uuid({ error: 'Invalid report' }).nullish(),
  reason: z.enum(reviewReasons, { error: 'Choose a reason' }),
  message: z
    .string()
    .trim()
    .min(1, { error: 'Tell us what is wrong' })
    .max(1000, { error: 'Message must be 1000 characters or fewer' }),
  contactEmail: z.email({ error: 'Enter a valid email address' }),
})

export type ReviewRequestInput = z.infer<typeof reviewRequestSchema>
