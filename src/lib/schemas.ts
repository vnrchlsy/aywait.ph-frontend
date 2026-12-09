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

function isRealDate(v: string): boolean {
  const [y, m, d] = v.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export const reportInputSchema = z.object({
  platform: z.enum(platforms, { error: 'Choose the app you booked with' }),
  plate: z
    .string()
    .max(12, { error: 'Enter a valid plate number' })
    .refine((v) => normalizePlate(v) !== null, { error: 'Enter a valid plate number' }),
  incidentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Enter the date of the ride' })
    .refine(isRealDate, { error: 'Enter a valid date' })
    .refine((v) => v >= '2020-01-01', { error: "Date can't be before 2020" })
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

function text(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === 'string' ? v : ''
}

/** Parses the report form; used by the form (before uploading) and by the server action. */
export function parseReportForm(formData: FormData) {
  return reportInputSchema.safeParse({
    platform: text(formData, 'platform'),
    plate: text(formData, 'plate'),
    incidentDate: text(formData, 'incidentDate'),
    incidentTime: text(formData, 'incidentTime'),
    categories: formData.getAll('categories').map(String),
    area: text(formData, 'area'),
    summary: text(formData, 'summary'),
    attested: formData.get('attested') === 'on',
  })
}


export const REPORT_NOT_FOUND = "That report couldn't be found for this plate."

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
    .max(12, { error: 'Enter a valid plate number' })
    .refine((v) => normalizePlate(v) !== null, { error: 'Enter a valid plate number' }),
  reportId: z.uuid({ error: REPORT_NOT_FOUND }).nullish(),
  reason: z.enum(reviewReasons, { error: 'Choose a reason' }),
  message: z
    .string()
    .trim()
    .min(1, { error: 'Tell us what is wrong' })
    .max(1000, { error: 'Message must be 1000 characters or fewer' }),
  contactEmail: z.string().trim().pipe(z.email({ error: 'Enter a valid email address' })),
})

export type ReviewRequestInput = z.infer<typeof reviewRequestSchema>

export { EVIDENCE_MAX_BYTES, EVIDENCE_TYPES, validateEvidence } from '@/lib/evidence'
