'use server'

import { headers } from 'next/headers'
import { after } from 'next/server'
import { createAdminSupabase } from '@/lib/supabase/admin'
import { createServerSupabase } from '@/lib/supabase/server'
import {
  cleanupProofOnError,
  DISPUTE_GENERIC_ERROR,
  disputeErrorMessage,
  hashCode,
  loggableDbError,
  newCode,
  precheckDispute,
  PROOF_BUCKET,
  sniffProofType,
} from '@/lib/disputes'
import { notifyEnv } from '@/lib/env'
import { DISPUTE_REASON_LABELS } from '@/lib/labels'
import { disputeCodeEmail, sendMail } from '@/lib/mailer'
import {
  disputeCodeSchema,
  disputeEmailSchema,
  disputeSubmitSchema,
  PROOF_MAX_BYTES,
  PROOF_SIZE_ERROR,
  PROOF_TYPE_ERROR,
  PROOF_TYPES,
  REPORT_NOT_FOUND,
  type ProofType,
} from '@/lib/schemas'
import { disputeTelegramText, notifyTelegram } from '@/lib/telegram'
import { verifyTurnstile } from '@/lib/turnstile'

export type DisputeResult = { ok: true } | { ok: false; error: string; field?: string }

// Nothing returned or logged here carries the email address or the code.

const SEND_CODE_FAILED = "Couldn't send the code. Try again."
const CODE_FAILED = "That code didn't work. Check it or send a new code."

function text(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === 'string' ? v : ''
}

function firstIssue(issues: { message: string; path: PropertyKey[] }[]): DisputeResult {
  const issue = issues[0]
  return { ok: false, error: issue.message, field: String(issue.path[0] ?? '') }
}

/** Turnstile, then a new code stored as a hash and emailed. */
export async function requestDisputeCode(formData: FormData): Promise<DisputeResult> {
  const token = text(formData, 'cf-turnstile-response')
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || undefined
  if (!token || !(await verifyTurnstile(token, ip))) {
    return { ok: false, error: "Couldn't verify you're human. Try again." }
  }

  const parsed = disputeEmailSchema.safeParse({ email: text(formData, 'email') })
  if (!parsed.success) return firstIssue(parsed.error.issues)
  const { email } = parsed.data

  const code = newCode()
  const { error } = await createAdminSupabase().rpc('create_dispute_code', {
    p_email: email,
    p_code_hash: hashCode(code),
  })
  if (error) {
    console.error('create_dispute_code failed:', loggableDbError(error))
    return { ok: false, error: error.message === 'code_rate_limited' ? disputeErrorMessage(error.message) : SEND_CODE_FAILED }
  }

  try {
    await sendMail({ to: email, ...disputeCodeEmail(code) })
  } catch (err) {
    // SMTP errors can quote the recipient; log only the error code.
    console.error('dispute code email failed:', (err as { code?: string })?.code ?? 'unknown')
    return { ok: false, error: SEND_CODE_FAILED }
  }
  return { ok: true }
}

/** Checks the code; a match marks it confirmed in the database (5 wrong tries kill it). */
export async function verifyDisputeCode(formData: FormData): Promise<DisputeResult> {
  const parsed = disputeCodeSchema.safeParse({ email: text(formData, 'email'), code: text(formData, 'code') })
  if (!parsed.success) return firstIssue(parsed.error.issues)

  const { data, error } = await createAdminSupabase().rpc('check_dispute_code', {
    p_email: parsed.data.email,
    p_code_hash: hashCode(parsed.data.code),
  })
  if (error) {
    console.error('check_dispute_code failed:', loggableDbError(error))
    return { ok: false, error: DISPUTE_GENERIC_ERROR }
  }
  // Wrong, expired, used up or never sent all read the same.
  return data === true ? { ok: true } : { ok: false, error: CODE_FAILED, field: 'code' }
}

type Proof = { bytes: Uint8Array; type: ProofType }

/** Size and real image type (magic bytes), checked before anything is uploaded. */
async function readProof(value: FormDataEntryValue | null): Promise<Proof | null | { error: string }> {
  if (!(value instanceof File) || value.size === 0) return null
  if (value.size > PROOF_MAX_BYTES) return { error: PROOF_SIZE_ERROR }
  const bytes = new Uint8Array(await value.arrayBuffer())
  if (bytes.byteLength > PROOF_MAX_BYTES) return { error: PROOF_SIZE_ERROR }
  // The declared MIME type is the browser's guess; trust only the file's own bytes.
  const type = sniffProofType(bytes)
  if (!type) return { error: PROOF_TYPE_ERROR }
  return { bytes, type }
}

/** Saves the dispute and hides the named report (one DB transaction). Uploads the proof first; deletes it if the save fails. */
export async function submitDispute(formData: FormData): Promise<DisputeResult> {
  const parsed = disputeSubmitSchema.safeParse({
    email: text(formData, 'email'),
    plate: text(formData, 'plate'),
    reportId: text(formData, 'report'),
    reason: text(formData, 'reason'),
    // A form post turns each line break into CRLF; count it as the one character the form counted.
    details: text(formData, 'details').replace(/\r\n/g, '\n'),
  })
  if (!parsed.success) return firstIssue(parsed.error.issues)
  const input = parsed.data

  const proof = await readProof(formData.get('proof'))
  if (proof && 'error' in proof) return { ok: false, error: proof.error, field: 'proof' }

  // The report must be public on this plate (the database re-checks it is still verified).
  const { data: report, error: reportError } = await (await createServerSupabase())
    .from('public_reports')
    .select('id')
    .eq('id', input.reportId)
    .eq('plate', input.plate)
    .maybeSingle()
  if (reportError) {
    console.error('dispute report lookup failed:', loggableDbError(reportError))
    return { ok: false, error: DISPUTE_GENERIC_ERROR }
  }
  if (!report) return { ok: false, error: REPORT_NOT_FOUND, field: 'report' }

  const admin = createAdminSupabase()

  // Nothing is stored for a caller without a confirmed code, or for a plate that is already blocked.
  const blocked = await precheckDispute(admin, input.email, input.plate)
  if (blocked) {
    if (blocked === 'db_error') console.error('dispute precheck failed')
    return { ok: false, error: disputeErrorMessage(blocked), ...(blocked === 'code_not_verified' ? { field: 'code' } : {}) }
  }

  let proofPath: string | null = null
  if (proof) {
    const path = `${crypto.randomUUID()}.${PROOF_TYPES[proof.type]}`
    const { error: uploadError } = await admin.storage
      .from(PROOF_BUCKET)
      .upload(path, proof.bytes, { contentType: proof.type, upsert: false })
    if (uploadError) {
      console.error('dispute proof upload failed')
      // An ambiguous failure (e.g. a timeout) may still have written the object.
      await cleanupProofOnError(admin.storage, path)
      return { ok: false, error: "Couldn't upload the photo. Try again.", field: 'proof' }
    }
    proofPath = path
  }

  let saved = false
  try {
    const { error } = await admin.rpc('submit_dispute', {
      p_email: input.email,
      p_report_id: input.reportId,
      p_reason: input.reason,
      ...(proofPath ? { p_proof_path: proofPath } : {}),
      ...(input.details ? { p_message: input.details } : {}),
    })
    if (error) {
      console.error('submit_dispute failed:', loggableDbError(error))
      return { ok: false, error: disputeErrorMessage(error.message), ...(error.message === 'code_not_verified' ? { field: 'code' } : {}) }
    }
    saved = true
  } finally {
    if (!saved) await cleanupProofOnError(admin.storage, proofPath)
  }

  // After the response: an optional admin alert with plate, reason and link only. notifyTelegram never throws.
  const { adminSiteUrl } = notifyEnv()
  after(() =>
    notifyTelegram(
      disputeTelegramText({
        plate: input.plate,
        reasonLabel: DISPUTE_REASON_LABELS[input.reason],
        adminSiteUrl,
      }),
    ),
  )
  return { ok: true }
}
