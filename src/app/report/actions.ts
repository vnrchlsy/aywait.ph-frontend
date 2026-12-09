'use server'

import { createServerSupabase } from '@/lib/supabase/server'
import { createAdminSupabase } from '@/lib/supabase/admin'
import { normalizePlate } from '@/lib/plate'
import { EVIDENCE_TYPES, validateEvidence } from '@/lib/evidence'
import { reportInputSchema } from '@/lib/schemas'

export type SubmitResult = { ok: true } | { ok: false; error: string; field?: string }

const GENERIC_ERROR = "Couldn't submit your report. Try again."

function text(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === 'string' ? v : ''
}

export async function submitReport(formData: FormData): Promise<SubmitResult> {
  const supabase = await createServerSupabase()
  const { data: userData } = await supabase.auth.getUser()
  const user = userData.user
  if (!user) return { ok: false, error: 'Sign in to submit a report.' }

  const parsed = reportInputSchema.safeParse({
    platform: text(formData, 'platform'),
    plate: text(formData, 'plate'),
    incidentDate: text(formData, 'incidentDate'),
    incidentTime: text(formData, 'incidentTime'),
    categories: formData.getAll('categories').map(String),
    area: text(formData, 'area'),
    summary: text(formData, 'summary'),
    attested: formData.get('attested') === 'on' ? true : false,
  })
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { ok: false, error: issue.message, field: String(issue.path[0] ?? '') }
  }
  const input = parsed.data

  const file = formData.get('evidence')
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'Attach your booking screenshot', field: 'evidence' }
  }
  const evidenceError = validateEvidence(file)
  if (evidenceError) return { ok: false, error: evidenceError, field: 'evidence' }

  const path = `${user.id}/${crypto.randomUUID()}.${EVIDENCE_TYPES[file.type]}`
  const { error: uploadError } = await supabase.storage
    .from('evidence')
    .upload(path, file, { contentType: file.type, upsert: false })
  if (uploadError) {
    console.error('evidence upload failed', uploadError)
    return { ok: false, error: GENERIC_ERROR }
  }

  const { error: insertError } = await supabase.from('reports').insert({
    platform: input.platform,
    plate: normalizePlate(input.plate)!,
    plate_display: input.plate.trim().toUpperCase(),
    incident_date: input.incidentDate,
    incident_time: input.incidentTime ? input.incidentTime : null,
    categories: input.categories,
    area: input.area ? input.area : null,
    summary: input.summary,
    source_type: 'verified_booking',
    status: 'pending',
    submitted_by: user.id,
    evidence_path: path,
  })

  if (insertError) {
    console.error('report insert failed', insertError)
    const { error: removeError } = await createAdminSupabase().storage.from('evidence').remove([path])
    if (removeError) console.error('orphan evidence cleanup failed', removeError)
    const limited = insertError.message?.includes('rate_limited')
    return {
      ok: false,
      error: limited ? "You've reached today's limit of 5 reports. Try again tomorrow." : GENERIC_ERROR,
    }
  }
  return { ok: true }
}
