import { normalizePlate } from '@/lib/plate'
import { getPlateSummary } from '@/lib/queries'

export async function GET(_request: Request, { params }: { params: Promise<{ plate: string }> }) {
  const { plate: raw } = await params
  const plate = normalizePlate(decodeURIComponent(raw))
  if (!plate) return Response.json({ error: 'Invalid plate' }, { status: 400 })
  const summary = await getPlateSummary(plate)
  return Response.json({ reportCount: summary?.report_count ?? 0 })
}
