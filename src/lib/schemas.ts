import { z } from 'zod'
import { normalizePlate } from '@/lib/plate'
import { CATEGORY_LABELS, DISPUTE_REASON_LABELS, PLATFORM_LABELS, type DisputeReason } from '@/lib/labels'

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

/** Earliest ride date still shown publicly: `today - 18 months`, clamped to month end like Postgres intervals. */
export function oldestReportableDate(today: string): string {
  const [y, m, d] = today.split('-').map(Number)
  const months = y * 12 + (m - 1) - 18
  const year = Math.floor(months / 12)
  const month = months % 12
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`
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
    .refine((v) => v >= oldestReportableDate(manilaToday()), { error: 'We only show rides from the last 18 months' })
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
  attested: z.literal(true, { error: 'Tick the attestation before you send your report' }),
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

const disputeReasons = Object.keys(DISPUTE_REASON_LABELS) as [DisputeReason, ...DisputeReason[]]

const email = z
  .string()
  .trim()
  .max(254, { error: 'Enter a valid email address' })
  .pipe(z.email({ error: 'Enter a valid email address' }))

export const disputeEmailSchema = z.object({ email })

export const disputeCodeSchema = z.object({
  email,
  code: z.string().trim().regex(/^\d{6}$/, { error: 'Enter the 6-digit code from the email' }),
})

// Optional free text for the moderator. The database allows 1000; the form and this schema stop at 500.
export const DISPUTE_DETAILS_MAX = 500

export const disputeSubmitSchema = z.object({
  email,
  plate: z
    .string()
    .max(12, { error: 'Enter a valid plate number' })
    .transform((v, ctx) => {
      const plate = normalizePlate(v)
      if (!plate) {
        ctx.addIssue({ code: 'custom', message: 'Enter a valid plate number' })
        return z.NEVER
      }
      return plate
    }),
  reportId: z.uuid({ error: REPORT_NOT_FOUND }),
  reason: z.enum(disputeReasons, { error: 'Choose a reason' }),
  details: z
    .string()
    .trim()
    .max(DISPUTE_DETAILS_MAX, { error: `Details must be ${DISPUTE_DETAILS_MAX} characters or fewer` })
    .default(''),
})

export type DisputeSubmitInput = z.infer<typeof disputeSubmitSchema>

// Optional dispute proof: one photo, same 5 MB limit as passenger evidence, no HEIC (bucket allows these three).
export const PROOF_MAX_BYTES = 5 * 1024 * 1024
export const PROOF_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const
export type ProofType = keyof typeof PROOF_TYPES
export const PROOF_TYPE_ERROR = 'Upload a JPG, PNG or WebP image'
export const PROOF_SIZE_ERROR = 'Proof photo must be 5 MB or smaller'

/** Fast check on the declared type and size; the server re-checks the size and the actual bytes. */
export function validateProof(file: { type: string; size: number }): string | null {
  if (!(file.type in PROOF_TYPES)) return PROOF_TYPE_ERROR
  if (file.size > PROOF_MAX_BYTES) return PROOF_SIZE_ERROR
  return null
}

export { EVIDENCE_MAX_BYTES, EVIDENCE_TYPES, validateEvidence } from '@/lib/evidence'
