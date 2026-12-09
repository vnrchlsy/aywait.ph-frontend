import { test, expect } from '@playwright/test'
import { execSync } from 'node:child_process'
import { manilaMonthStartUtc } from '../src/lib/month'

function service() {
  const out = execSync('pnpm --dir ../aywait.ph-backend exec supabase status -o env', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  const get = (k: string) => out.match(new RegExp(`^${k}="?([^"\\n]*)"?$`, 'm'))?.[1] ?? ''
  const key = get('SERVICE_ROLE_KEY')
  return {
    base: `${get('API_URL')}/rest/v1`,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  }
}

test('home shows the tagline', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Pause muna bago sumakay.' })).toBeVisible()
})

test('home offers both paths', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible()
  const report = page.getByRole('link', { name: 'Report a ride' })
  await expect(report).toBeVisible()
  await expect(report).toHaveAttribute('href', '/report')
})

test('home shows the monthly report count', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/new reports? this month/)).toBeVisible()
})

test('share my trip opens from the details row', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Share alert' })).not.toBeVisible()
  await page.getByText('Share my trip').click()
  await expect(page.getByRole('button', { name: 'Share alert' })).toBeVisible()
})

test('home explains how reports are moderated and links to About', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/Passenger reports are checked before they go live/)).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'How AyWait works' })).toHaveAttribute('href', '/about')
})

test('the monthly count counts only published reports', async ({ page }) => {
  const { base, headers } = service()
  const since = encodeURIComponent(manilaMonthStartUtc())
  const countPublished = async () => {
    const res = await fetch(
      `${base}/reports?status=eq.published&created_at=gte.${since}&select=id`,
      { headers },
    )
    expect(res.ok).toBe(true)
    return ((await res.json()) as unknown[]).length
  }
  const published = await countPublished()
  expect(published).toBeGreaterThan(0)

  const submitter = await fetch(`${base}/reports?select=submitted_by&limit=1`, { headers })
  const [{ submitted_by }] = (await submitter.json()) as { submitted_by: string }[]
  const ins = await fetch(`${base}/reports?select=id`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify({
      plate: 'PND1234',
      plate_display: 'PND 1234',
      platform: 'move_it',
      incident_date: new Date().toISOString().slice(0, 10),
      categories: ['reckless_driving'],
      summary: 'Pending report that must not be counted.',
      status: 'pending',
      source_type: 'verified_booking',
      evidence_path: `${submitted_by}/pending-count.png`,
      submitted_by,
    }),
  })
  expect(ins.ok, await ins.clone().text()).toBe(true)
  const [{ id }] = (await ins.json()) as { id: string }[]
  try {
    await page.goto('/')
    const text = published === 1 ? '1 new report this month' : `${published} new reports this month`
    await expect(page.getByText(text, { exact: true })).toBeVisible()
  } finally {
    await fetch(`${base}/reports?id=eq.${id}`, { method: 'DELETE', headers })
  }
})
