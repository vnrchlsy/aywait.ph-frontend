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
