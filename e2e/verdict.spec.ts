import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { execSync } from 'node:child_process'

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

const PLATES = ['VRD3333', 'VRD1111', 'VRD0000']
const SEEDED = [...PLATES, 'VRD4444', 'VRD2222']

test.describe.configure({ mode: 'serial' })

test.describe('verdict banner', () => {
  const { base, headers } = service()

  async function clean() {
    for (const p of SEEDED) await fetch(`${base}/reports?plate=eq.${p}`, { method: 'DELETE', headers })
  }

  test.beforeAll(async () => {
    await clean()
    const res = await fetch(`${base}/profiles?select=id&role=eq.admin&limit=1`, { headers })
    const [{ id: submitted_by }] = (await res.json()) as { id: string }[]
    const row = (plate: string, status: string, n: number, post = false) => ({
      plate,
      plate_display: `${plate.slice(0, 3)} ${plate.slice(3)}`,
      platform: 'move_it',
      incident_date: '2026-12-01',
      categories: ['overcharging'],
      summary: `Seeded ${status} report ${n} for ${plate}.`,
      status,
      source_type: post ? 'public_post' : 'verified_booking',
      source_url: post ? `https://www.facebook.com/example/posts/${plate}-${n}` : null,
      source_site: post ? 'facebook' : null,
      evidence_path: `${submitted_by}/verdict-${plate}-${n}.png`,
      submitted_by,
    })
    const rows = [
      row('VRD3333', 'verified', 1, true),
      row('VRD3333', 'verified', 2, true),
      row('VRD3333', 'verified', 3, true),
      ...[1, 2, 3, 4, 5].map((n) => row('VRD4444', 'verified', n)),
      row('VRD2222', 'contested', 1),
      row('VRD1111', 'verified', 1),
      row('VRD1111', 'contested', 2),
      row('VRD1111', 'archived', 3),
      row('VRD1111', 'pending', 4),
    ]
    // The insert trigger forces created_at = now() and rate-limits to 5 per submitter per 24 h,
    // so insert one by one and backdate each row (updates are not forced) to stay under the limit.
    const old = new Date(Date.now() - 3 * 86400_000).toISOString()
    for (const r of rows) {
      const ins = await fetch(`${base}/reports?select=id`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=representation' },
        body: JSON.stringify(r),
      })
      expect(ins.ok, await ins.clone().text()).toBe(true)
      const [{ id }] = (await ins.json()) as { id: string }[]
      const upd = await fetch(`${base}/reports?id=eq.${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ created_at: old }),
      })
      expect(upd.ok, await upd.clone().text()).toBe(true)
    }
  })

  test.afterAll(clean)

  test('five reports from one passenger say so', async ({ page }) => {
    await page.goto('/plate/VRD4444')
    await expect(page.getByRole('heading', { level: 2, name: '5 reports' })).toBeVisible()
    await expect(page.getByText('All from the same passenger.')).toBeVisible()
  })

  test('a plate whose only report is disputed says Under review, not No reports yet', async ({ page }) => {
    await page.goto('/plate/VRD2222')
    await expect(page.getByRole('heading', { level: 2, name: 'Under review' })).toBeVisible()
    await expect(page.getByText('No reports yet')).toHaveCount(0)
    await expect(page.getByText('Seeded contested report')).toHaveCount(0)
  })

  test('the public key cannot copy reports in bulk', async () => {
    const out = execSync('pnpm --dir ../aywait.ph-backend exec supabase status -o env', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    const anon = out.match(/^ANON_KEY="?([^"\n]*)"?$/m)![1]
    for (const view of ['public_reports', 'plate_summary']) {
      const res = await fetch(`${base}/${view}?select=*`, { headers: { apikey: anon, Authorization: `Bearer ${anon}` } })
      expect((await res.json()).code, view).toBe('42501')
    }
  })

  test('3 reports show the count, not a judgement', async ({ page }) => {
    await page.goto('/plate/VRD3333')
    await expect(page.getByRole('heading', { level: 2, name: '3 reports' })).toBeVisible()
    await expect(page.locator('main')).not.toContainText(/flagged/i)
    await expect(page.getByText('3 passenger reports')).toBeVisible()
  })

  test('only the verified report counts, one card', async ({ page }) => {
    await page.goto('/plate/VRD1111')
    await expect(page.getByRole('heading', { level: 2, name: '1 report', exact: true })).toBeVisible()
    await expect(page.getByText('1 passenger report about this plate')).toBeVisible()
    await expect(page.getByRole('article')).toHaveCount(1)
  })

  test('no reports shows the neutral banner', async ({ page }) => {
    await page.goto('/plate/VRD0000')
    await expect(page.getByRole('heading', { level: 2, name: 'No reports yet' })).toBeVisible()
  })

  test('the trip log notice sits between the verdict and the reports, and only when there are reports', async ({ page }) => {
    await page.goto('/plate/VRD3333')
    const notice = page.getByRole('region', { name: 'Community Trip Log Notice' })
    await expect(notice).toContainText('not proof of what happened')
    const n = (await notice.boundingBox())!
    expect(n.y).toBeGreaterThan((await page.getByRole('heading', { name: '3 reports' }).boundingBox())!.y)
    expect(n.y + n.height).toBeLessThanOrEqual((await page.getByRole('article').first().boundingBox())!.y)
    await page.goto('/plate/VRD0000')
    await expect(page.getByText('No reports yet')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Community Trip Log Notice' }).filter({ visible: true })).toHaveCount(0)
  })

  test('cards link to a dispute for that report; bottom button for the plate', async ({ page }) => {
    await page.goto('/plate/VRD3333')
    const links = page.getByRole('link', { name: 'Dispute this report' })
    await expect(links).toHaveCount(3)
    for (const href of await links.evaluateAll((els) => els.map((e) => e.getAttribute('href')))) {
      expect(href).toMatch(/^\/review\?plate=VRD3333&report=[0-9a-f-]{36}$/)
    }
    await expect(page.getByRole('link', { name: 'Dispute or Request Review' })).toHaveAttribute(
      'href',
      '/review?plate=VRD3333',
    )
  })

  test('never says Clean, Safe or VERIFIED', async ({ page }) => {
    for (const p of PLATES) {
      await page.goto(`/plate/${p}`)
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
      // main only: the site footer's Safe-Harbor disclaimer is about the platform, not a driver
      const text = await page.locator('main').innerText()
      expect(text).not.toMatch(/clean/i)
      // Strip the allowed disclaimer, then nothing may call the driver safe.
      expect(text.replace(/doesn't mean the driver is safe/i, '')).not.toMatch(/\bsafe\b/i)
      expect(text).not.toMatch(/\bVERIFIED\b/)
    }
  })

  test('no sideways scroll at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    for (const p of PLATES) {
      await page.goto(`/plate/${p}`)
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    }
  })

  for (const scheme of ['light', 'dark'] as const) {
    test(`${scheme} mode has no serious axe violations on every tier`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      for (const p of PLATES) {
        await page.goto(`/plate/${p}`)
        await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
        const serious = violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
        expect(serious.map((v) => ({ plate: p, id: v.id, n: v.nodes.map((x) => x.target.join(' ')) }))).toEqual([])
      }
    })
  }

  test('sticky Report bar sits above the tab bar', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 500 })
    await page.goto('/plate/VRD3333')
    const bar = await page.getByRole('link', { name: 'Report a ride' }).boundingBox()
    const tabs = await page.getByRole('navigation', { name: 'Main' }).boundingBox()
    expect(bar!.y + bar!.height).toBeLessThanOrEqual(tabs!.y)
  })

  test('at 360x640 the sticky bar stays above the tab bar mid-scroll and nothing is covered at the end', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await page.goto('/plate/VRD4444')
    const bar = page.getByRole('link', { name: 'Report a ride' })
    const tabs = page.getByRole('navigation', { name: 'Main' })
    await expect(bar).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2))
    const b = (await bar.boundingBox())!
    const t = (await tabs.boundingBox())!
    expect(b.y + b.height).toBeLessThanOrEqual(t.y)
    expect(t.y + t.height).toBeLessThanOrEqual(640)
    expect(b.y).toBeGreaterThanOrEqual(0)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const b2 = (await bar.boundingBox())!
    const card = (await page.getByRole('article').last().boundingBox())!
    expect(card.y + card.height).toBeLessThanOrEqual(b2.y)
    const about = (await page.getByRole('contentinfo').getByRole('link', { name: 'About' }).boundingBox())!
    expect(about.y).toBeGreaterThanOrEqual(b2.y + b2.height)
    expect(about.y + about.height).toBeLessThanOrEqual((await tabs.boundingBox())!.y)
  })
})
