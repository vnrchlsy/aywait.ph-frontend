import 'server-only'
import { createAdminSupabase } from '@/lib/supabase/admin'
import type { Database } from '@/lib/database.types'
import type { ReportCategory } from '@/lib/labels'
import { manilaMonthStartUtc } from '@/lib/month'

// The two public views are readable only by the service role, so nobody can copy every report with the
// browser's public key. Keep every read here on the server and limited to one plate (or a bare count).

type PublicReportRow = Database['public']['Views']['public_reports']['Row']
// The view computes incident_date, so its generated type is nullable; the table column never is.
export type PublicReport = Omit<PublicReportRow, 'incident_date'> & { incident_date: string }

type PlateSummaryRow = Database['public']['Views']['plate_summary']['Row']
export type PlateSummary = {
  plate: string
  plate_display: string
  report_count: number
  /** Different reporters: a passenger counts once, each public post counts once. */
  source_count: number
  /** Reports hidden while a dispute is reviewed. */
  under_review_count: number
  category_counts: Partial<Record<ReportCategory, number>>
  last_incident_date: string | null
}

function parseCounts(value: PlateSummaryRow['category_counts']): PlateSummary['category_counts'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out: Partial<Record<ReportCategory, number>> = {}
  for (const [key, count] of Object.entries(value)) {
    if (typeof count === 'number') out[key as ReportCategory] = count
  }
  return out
}

export async function getPlateSummary(plate: string): Promise<PlateSummary | null> {
  const supabase = createAdminSupabase()
  const { data, error } = await supabase
    .from('plate_summary')
    .select('*')
    .eq('plate', plate)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    plate: data.plate,
    plate_display: data.plate_display ?? data.plate,
    report_count: data.report_count ?? 0,
    source_count: data.source_count ?? 0,
    under_review_count: data.under_review_count ?? 0,
    category_counts: parseCounts(data.category_counts),
    last_incident_date: data.last_incident_date,
  }
}

export async function getPublicReports(plate: string): Promise<PublicReport[]> {
  const supabase = createAdminSupabase()
  const { data, error } = await supabase
    .from('public_reports')
    .select('*')
    .eq('plate', plate)
    .order('incident_date', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as PublicReport[]
}

export async function getMonthlyReportCount(): Promise<number> {
  const supabase = createAdminSupabase()
  const { count, error } = await supabase
    .from('public_reports')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', manilaMonthStartUtc())
  if (error) throw error
  return count ?? 0
}
