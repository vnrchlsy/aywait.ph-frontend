'use server'

import { headers } from 'next/headers'
import { createAdminSupabase } from '@/lib/supabase/admin'
import { createServerSupabase } from '@/lib/supabase/server'
import { normalizePlate } from '@/lib/plate'
import { REPORT_NOT_FOUND, reviewRequestSchema } from '@/lib/schemas'
import { verifyTurnstile } from '@/lib/turnstile'

export type ReviewResult = { ok: true } | { ok: false; error: string; field?: string }

const GENERIC_ERROR = "Couldn't send your request. Try again."

function text(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === 'string' ? v : ''
}

export async function submitReviewRequest(formData: FormData): Promise<ReviewResult> {
  const token = text(formData, 'cf-turnstile-response')
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || undefined
  if (!token || !(await verifyTurnstile(token, ip))) {
    return { ok: false, error: "Couldn't verify you're human. Try again." }
  }

  const parsed = reviewRequestSchema.safeParse({
    plate: text(formData, 'plate'),
    reportId: text(formData, 'report') || null,
    reason: text(formData, 'reason'),
    message: text(formData, 'message'),
    contactEmail: text(formData, 'contactEmail'),
  })
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { ok: false, error: issue.message, field: String(issue.path[0] ?? '') }
  }
  const input = parsed.data
  const plate = normalizePlate(input.plate)!

  // A linked report must be a published report for the same plate.
  if (input.reportId) {
    const { data: report, error: reportError } = await (await createServerSupabase())
      .from('public_reports')
      .select('id')
      .eq('id', input.reportId)
      .eq('plate', plate)
      .maybeSingle()
    if (reportError) {
      console.error('review request report lookup failed', reportError)
      return { ok: false, error: GENERIC_ERROR }
    }
    if (!report) return { ok: false, error: REPORT_NOT_FOUND, field: 'reportId' }
  }

  const { error } = await createAdminSupabase()
    .from('review_requests')
    .insert({
      plate,
      report_id: input.reportId ?? null,
      reason: input.reason,
      message: input.message,
      contact_email: input.contactEmail,
    })
  if (error) {
    console.error('review request insert failed', error)
    const limited = error.message?.includes('rate_limited')
    return {
      ok: false,
      error: limited ? "You've sent 3 requests today. Try again tomorrow." : GENERIC_ERROR,
    }
  }
  return { ok: true }
}
