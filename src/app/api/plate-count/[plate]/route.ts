import { connection } from 'next/server'
import { normalizePlate } from '@/lib/plate'
import { getPlateSummary } from '@/lib/queries'

export async function GET(_request: Request, { params }: { params: Promise<{ plate: string }> }) {
  await connection()
  const { plate: raw } = await params
  let decoded: string
  try {
    decoded = decodeURIComponent(raw)
  } catch (err) {
    if (err instanceof URIError) return Response.json({ error: 'Invalid plate' }, { status: 400 })
    throw err
  }
  const plate = normalizePlate(decoded)
  if (!plate) return Response.json({ error: 'Invalid plate' }, { status: 400 })
  const summary = await getPlateSummary(plate)
  return Response.json({ reportCount: summary?.report_count ?? 0, underReview: summary?.under_review_count ?? 0 })
}
