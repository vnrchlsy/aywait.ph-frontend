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

export const EVIDENCE_READ_ERROR = "Couldn't read that image. Save it as a PNG or JPG and try again."

// Phones refuse larger canvases (iOS stops at about 16.7 million pixels).
const MAX_PIXELS = 16_000_000

/**
 * Redraws the image in the browser, so only its pixels are uploaded: location, device and other hidden
 * photo data stay behind. HEIC becomes JPEG. Throws if the browser can't read the file.
 */
export async function stripImageMetadata(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (image.width * image.height)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(image.width * scale))
  canvas.height = Math.max(1, Math.floor(image.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no canvas')
  // JPEG has no transparency; without this, see-through areas turn black.
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9))
  let out = file.type === 'image/png' ? await encode('image/png') : await encode('image/jpeg')
  if (out && out.size > EVIDENCE_MAX_BYTES) out = await encode('image/jpeg')
  if (!out || out.size > EVIDENCE_MAX_BYTES) throw new Error('encode failed')
  return out
}
