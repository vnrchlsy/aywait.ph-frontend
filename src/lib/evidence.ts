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

// Evidence objects live at `<user id>/<random uuid>.<ext>` in the private `evidence` bucket.
const EVIDENCE_NAME = /^[0-9a-f-]{36}\.(png|jpe?g|webp|heic)$/

export function newEvidencePath(userId: string, type: string): string {
  return `${userId}/${crypto.randomUUID()}.${EVIDENCE_TYPES[type]}`
}

/** True only for a path in the given user's own folder with the expected object name. */
export function isOwnEvidencePath(path: unknown, userId: string): path is string {
  if (typeof path !== 'string' || !path.startsWith(`${userId}/`)) return false
  return EVIDENCE_NAME.test(path.slice(userId.length + 1))
}
