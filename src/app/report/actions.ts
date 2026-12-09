'use server'

import { createServerSupabase } from '@/lib/supabase/server'
import { createAdminSupabase } from '@/lib/supabase/admin'
import { normalizePlate } from '@/lib/plate'
import { isOwnEvidencePath } from '@/lib/evidence'
import { parseReportForm } from '@/lib/schemas'

export type SubmitResult = { ok: true } | { ok: false; error: string; field?: string }

const GENERIC_ERROR = "Couldn't submit your report. Try again."
const MISSING_EVIDENCE = 'Attach your booking screenshot'

// The screenshot is uploaded by the browser straight to Storage (Vercel caps Server Action
// bodies at 4.5 MB); this action only receives its path.
export async function submitReport(formData: FormData): Promise<SubmitResult> {
  const supabase = await createServerSupabase()
  const { data: userData } = await supabase.auth.getUser()
  const user = userData.user
  if (!user) return { ok: false, error: 'Sign in to submit a report.' }

  const evidencePath = formData.get('evidence_path')
  if (!isOwnEvidencePath(evidencePath, user.id)) {
    return { ok: false, error: MISSING_EVIDENCE, field: 'evidence' }
  }
  const path = evidencePath

  // The object must exist and must not already back another report (so the cleanup below
  // can never delete evidence that a report relies on).
  const admin = createAdminSupabase()
  const fileName = path.slice(user.id.length + 1)
  const [{ data: objects, error: listError }, { data: used, error: usedError }] = await Promise.all([
    admin.storage.from('evidence').list(user.id, { search: fileName, limit: 1 }),
    supabase.from('reports').select('id').eq('evidence_path', path).limit(1),
  ])
  if (listError || usedError) {
    console.error('evidence check failed', listError ?? usedError)
    return { ok: false, error: GENERIC_ERROR }
  }
  if (!objects?.some((o) => o.name === fileName) || (used?.length ?? 0) > 0) {
    return { ok: false, error: MISSING_EVIDENCE, field: 'evidence' }
  }

  const discardEvidence = async () => {
    const { error } = await admin.storage.from('evidence').remove([path])
    if (error) console.error('orphan evidence cleanup failed', error)
  }

  const parsed = parseReportForm(formData)
  if (!parsed.success) {
    await discardEvidence()
    const issue = parsed.error.issues[0]
    return { ok: false, error: issue.message, field: String(issue.path[0] ?? '') }
  }
  const input = parsed.data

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
    await discardEvidence()
    const limited = insertError.message?.includes('rate_limited')
    return {
      ok: false,
      error: limited ? "You've reached today's limit of 5 reports. Try again tomorrow." : GENERIC_ERROR,
    }
  }
  return { ok: true }
}
