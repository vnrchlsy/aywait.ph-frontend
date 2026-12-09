import 'server-only'
import { createHash, randomInt } from 'node:crypto'
import { REPORT_NOT_FOUND, type ProofType } from '@/lib/schemas'

export const PROOF_BUCKET = 'dispute-proof'

export const DISPUTE_GENERIC_ERROR = "Couldn't send your dispute. Try again."

/** SHA-256 hex of the code; only this is stored (compared in SQL). */
export function hashCode(code: string): string {
  return createHash('sha256').update(code).digest('hex')
}

/** A uniformly random 6-digit code, zero-padded. */
export function newCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}

const MESSAGES: Record<string, string> = {
  dispute_active: 'This plate already has a dispute in review.',
  dispute_recent: 'A dispute for this plate was filed in the last 30 days.',
  code_not_verified: 'Confirm the code we emailed you first.',
  report_not_disputable: REPORT_NOT_FOUND,
  rate_limited: "You've sent 3 requests today. Try again tomorrow.",
  code_rate_limited: 'Too many codes requested. Try again in an hour.',
}

/** Maps a database error token (PostgREST `message`) to plain words; anything unknown is generic. */
export function disputeErrorMessage(dbError: string): string {
  return Object.hasOwn(MESSAGES, dbError) ? MESSAGES[dbError] : DISPUTE_GENERIC_ERROR
}

/** The token if it is one we raise on purpose, else a fixed label: safe to log (no row data, no email). */
export function loggableDbError(err: { message?: string; code?: string } | null | undefined): string {
  const msg = err?.message ?? ''
  return Object.hasOwn(MESSAGES, msg) || msg === 'invalid_reason' ? msg : `db error ${err?.code ?? 'unknown'}`
}

type ProofStorage = {
  from(bucket: string): { remove(paths: string[]): Promise<{ error: unknown }> }
}

/** Deletes an uploaded proof after a failed submit so no possible ID photo is left behind. Never throws. */
export async function cleanupProofOnError(storage: ProofStorage, path: string | null): Promise<void> {
  if (!path) return
  try {
    const { error } = await storage.from(PROOF_BUCKET).remove([path])
    if (error) console.error('dispute proof cleanup failed')
  } catch {
    console.error('dispute proof cleanup failed: request error')
  }
}

function startsWith(bytes: Uint8Array, sig: readonly number[], at = 0): boolean {
  if (bytes.length < at + sig.length) return false
  return sig.every((b, i) => bytes[at + i] === b)
}

const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0))

/** The image type from the file's first bytes, whatever MIME type the browser declared; null if not JPEG/PNG/WebP. */
export function sniffProofType(bytes: Uint8Array): ProofType | null {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (startsWith(bytes, ascii('RIFF')) && startsWith(bytes, ascii('WEBP'), 8)) return 'image/webp'
  return null
}
