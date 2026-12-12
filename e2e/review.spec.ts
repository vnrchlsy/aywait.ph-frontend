import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'

// The no-account dispute flow at /review: pick one report, confirm an emailed code, give a reason
// (and optionally one proof photo), submit; the report is hidden from lookup until an admin decides.

const MAILPIT = 'http://127.0.0.1:54324'

function service() {
  const out = execSync('pnpm --dir ../aywait.ph-backend exec supabase status -o env', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  const get = (k: string) => out.match(new RegExp(`^${k}="?([^"\\n]*)"?$`, 'm'))?.[1] ?? ''
  const key = get('SERVICE_ROLE_KEY')
  return {
    api: get('API_URL'),
    base: `${get('API_URL')}/rest/v1`,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  }
}

const { api, base, headers } = service()

// One plate per test: a plate allows one dispute per 30 days, so tests never share one.
const P = {
  card: 'DSP1001',
  bottom: 'DSP1002',
  second: 'DSP1003',
  proof: 'DSP1004',
  bigProof: 'DSP1005',
  expired: 'DSP1006',
  lookup: 'DSP1007',
  axeLight: 'DSP1008',
  axeDark: 'DSP1009',
  recent: 'DSP1010',
}
const PLATES = Object.values(P)

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
let seq = 0
const newEmail = (tag: string) => `f4-${tag}-${Date.now()}-${seq++}@dispute.test`

async function rest(path: string, init: RequestInit = {}) {
  const res = await fetch(`${base}${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } })
  expect(res.ok, `${init.method ?? 'GET'} ${path}: ${await res.clone().text()}`).toBe(true)
  return res
}

async function proofObjects(): Promise<string[]> {
  const res = await fetch(`${api}/storage/v1/object/list/dispute-proof`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ prefix: '', limit: 1000 }),
  })
  expect(res.ok, await res.clone().text()).toBe(true)
  return ((await res.json()) as { name: string }[]).map((o) => o.name)
}

async function clean() {
  const list = PLATES.join(',')
  const rows = (await (await rest(`/review_requests?select=proof_path&plate=in.(${list})`)).json()) as {
    proof_path: string | null
  }[]
  const proofs = rows.map((r) => r.proof_path).filter((p): p is string => !!p)
  if (proofs.length) {
    await fetch(`${api}/storage/v1/object/dispute-proof`, {
      method: 'DELETE',
      headers,
      body: JSON.stringify({ prefixes: proofs }),
    })
  }
  await rest(`/review_requests?plate=in.(${list})`, { method: 'DELETE' })
  await rest(`/reports?plate=in.(${list})`, { method: 'DELETE' })
  await rest(`/dispute_codes?email=like.f4-*`, { method: 'DELETE' })
}

type Seeded = { id: string; summary: string; date: string }
const seeded: Record<string, Seeded[]> = {}

async function seedPlate(plate: string, n: number, submittedBy: string) {
  // The insert trigger forces created_at = now() and rate-limits to 5 per submitter per 24 h,
  // so insert one by one and backdate each row (updates are not forced) to stay under the limit.
  const old = new Date(Date.now() - 3 * 86400_000).toISOString()
  seeded[plate] = []
  for (let i = 1; i <= n; i++) {
    const date = `2026-11-${String(10 + i).padStart(2, '0')}`
    const summary = `Dispute seed ${i} for ${plate}.`
    const ins = await rest(`/reports?select=id`, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        plate,
        plate_display: `${plate.slice(0, 3)} ${plate.slice(3)}`,
        platform: i === 1 ? 'grab' : 'angkas',
        incident_date: date,
        categories: i === 1 ? ['overcharging'] : ['reckless_driving'],
        summary,
        status: 'verified',
        source_type: 'verified_booking',
        evidence_path: `${submittedBy}/dispute-${plate}-${i}.png`,
        submitted_by: submittedBy,
      }),
    })
    const [{ id }] = (await ins.json()) as { id: string }[]
    await rest(`/reports?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ created_at: old }) })
    seeded[plate].push({ id, summary, date })
  }
}

async function readCode(email: string): Promise<string> {
  let id = ''
  await expect
    .poll(
      async () => {
        const res = await fetch(`${MAILPIT}/api/v1/messages`)
        const { messages } = (await res.json()) as {
          messages: { ID: string; Subject: string; To: { Address: string }[] }[]
        }
        // Newest first.
        const m = messages.find((x) => x.To.some((t) => t.Address.toLowerCase() === email.toLowerCase()))
        id = m?.ID ?? ''
        return m?.Subject ?? ''
      },
      { timeout: 20_000 },
    )
    .toBe('Your AyWait dispute code')
  const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json()) as { Text: string }
  const code = msg.Text.match(/\b(\d{6})\b/)?.[1]
  expect(code).toMatch(/^\d{6}$/)
  return code!
}

const sendDispute = (page: Page) => page.getByRole('button', { name: 'Submit Review Request' })
const SUCCESS =
  'Request received. While our moderation team reviews your submission (typically within 24 to 48 hours), the contested entry has been temporarily hidden from public search results.'
const CODE_FAILED = "That code didn't work. Check it or send a new code."

async function sendCode(page: Page, email: string) {
  await page.getByRole('textbox', { name: 'Contact email' }).fill(email)
  // The Turnstile test key auto-passes; wait for its token before asking for a code.
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue('', { timeout: 20_000 })
  await page.getByRole('button', { name: 'Send code' }).click()
  await expect(page.getByText('We sent a 6-digit code to your email.')).toBeVisible()
}

async function confirmCode(page: Page, code: string) {
  await page.getByRole('textbox', { name: '6-digit code' }).fill(code)
  await page.getByRole('button', { name: 'Confirm' }).click()
}

async function confirmEmail(page: Page, email: string) {
  await sendCode(page, email)
  await confirmCode(page, await readCode(email))
  await expect(sendDispute(page)).toBeVisible()
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  await clean()
  const res = await rest(`/profiles?select=id&role=eq.admin&limit=1`)
  const [{ id }] = (await res.json()) as { id: string }[]
  await seedPlate(P.card, 2, id)
  await seedPlate(P.bottom, 2, id)
  await seedPlate(P.second, 2, id)
  await seedPlate(P.recent, 2, id)
  for (const p of [P.proof, P.bigProof, P.expired, P.lookup, P.axeLight, P.axeDark]) await seedPlate(p, 1, id)
})

test.afterAll(clean)

test.beforeEach(async () => {
  await fetch(`${MAILPIT}/api/v1/messages`, { method: 'DELETE' })
})

test('from a card: a wrong code blocks, the right code lets the dispute through and hides only that report', async ({ page }) => {
  const [a, b] = seeded[P.card]
  const email = newEmail('card')
  await page.goto(`/plate/${P.card}`)
  await expect(page.getByText('2 passenger reports about this plate')).toBeVisible()
  await page.getByRole('article').filter({ hasText: a.summary }).getByRole('link', { name: 'Dispute this report' }).click()
  await expect(page).toHaveURL(`/review?plate=${P.card}&report=${a.id}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Request Record Review or Removal' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Which report?' })).toBeHidden()

  await sendCode(page, email)
  const code = await readCode(email)

  await confirmCode(page, code === '000000' ? '111111' : '000000')
  await expect(page.getByRole('alert').filter({ hasText: CODE_FAILED })).toBeVisible()
  await expect(sendDispute(page)).toBeHidden()

  await confirmCode(page, code)
  await expect(sendDispute(page)).toBeVisible()
  await expect(page.getByText('This report will be hidden from lookup as soon as you submit, while we review it.')).toBeVisible()
  const agree = page.getByText('By submitting you agree to the')
  await expect(agree).toBeVisible()
  await expect(agree.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
  await expect(agree.getByRole('link', { name: 'Privacy notice' })).toHaveAttribute('href', '/privacy')
  await page.getByRole('radio', { name: 'Vehicle was recently transferred / new owner or driver' }).check()
  await page.getByLabel('Supporting details / reference (optional)').fill('Deed of Sale dated Nov 2.')
  await sendDispute(page).click()
  await expect(page.getByRole('status').filter({ hasText: SUCCESS })).toBeVisible()

  await page.goto(`/plate/${P.card}`)
  await expect(page.getByText('1 passenger report about this plate')).toBeVisible()
  await expect(page.getByText(a.summary)).toHaveCount(0)
  await expect(page.getByText(b.summary)).toBeVisible()

  const [row] = (await (await rest(`/review_requests?select=report_id,reason,message,contact_email,status&plate=eq.${P.card}`)).json()) as {
    report_id: string
    reason: string
    message: string | null
    contact_email: string
    status: string
  }[]
  expect(row).toEqual({ report_id: a.id, reason: 'new_owner', message: 'Deed of Sale dated Nov 2.', contact_email: email, status: 'open' })
})

test('from the bottom button: pick one report from the list, then dispute it', async ({ page }) => {
  const [a, b] = seeded[P.bottom]
  const email = newEmail('bottom')
  await page.goto(`/plate/${P.bottom}`)
  await page.getByRole('link', { name: 'Dispute or Request Review' }).click()
  await expect(page).toHaveURL(`/review?plate=${P.bottom}`)
  await expect(page.getByRole('heading', { name: 'Which report?' })).toBeVisible()
  const options = page.getByRole('radio')
  await expect(options).toHaveCount(2)
  // Newest first, showing date, platform and categories — never the passenger or the summary.
  await expect(options.nth(0)).toHaveAccessibleName('Nov 12, 2026 · Angkas · Reckless driving')
  await expect(options.nth(1)).toHaveAccessibleName('Nov 11, 2026 · Grab · Overcharging')
  // (Next keeps the plate page mounted but hidden, so look only at what is visible.)
  await expect(page.getByText(a.summary).filter({ visible: true })).toHaveCount(0)

  // Next without a pick explains itself.
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Choose the report you want to dispute' })).toBeVisible()

  await options.nth(0).check()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Confirm your email' })).toBeVisible()
  // The flow has started: the tab bar gives way to the flow's own Close.
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Close' })).toBeVisible()

  await confirmEmail(page, email)
  await page.getByRole('radio', { name: 'Incident did not occur / mistaken plate number' }).check()
  await sendDispute(page).click()
  await expect(page.getByRole('status').filter({ hasText: SUCCESS })).toBeVisible()

  await page.goto(`/plate/${P.bottom}`)
  await expect(page.getByText(b.summary)).toHaveCount(0)
  await expect(page.getByText(a.summary)).toBeVisible()
})

test('a second dispute on the same plate is refused', async ({ page }) => {
  const [a, b] = seeded[P.second]
  // First dispute straight through the database functions (service role).
  const first = newEmail('first')
  const hash = sha256('123456')
  await rest('/rpc/create_dispute_code', { method: 'POST', body: JSON.stringify({ p_email: first, p_code_hash: hash }) })
  await rest('/rpc/check_dispute_code', { method: 'POST', body: JSON.stringify({ p_email: first, p_code_hash: hash }) })
  await rest('/rpc/submit_dispute', {
    method: 'POST',
    body: JSON.stringify({ p_email: first, p_report_id: a.id, p_reason: 'wrong_plate' }),
  })

  await page.goto(`/plate/${P.second}`)
  await page.getByRole('article').filter({ hasText: b.summary }).getByRole('link', { name: 'Dispute this report' }).click()
  await confirmEmail(page, newEmail('second'))
  await page.getByRole('radio', { name: 'Other privacy or accuracy concern' }).check()
  // With a proof photo: it is uploaded before the database refuses, so it must be deleted again.
  const before = await proofObjects()
  await page.getByLabel('Proof photo (optional)').setInputFiles('e2e/fixtures/receipt.png')
  await sendDispute(page).click()
  await expect(page.getByRole('alert').filter({ hasText: 'This plate already has a dispute in review.' })).toBeVisible()
  await expect(page.getByText(SUCCESS)).toHaveCount(0)
  expect((await proofObjects()).sort()).toEqual(before.sort())

  // Nothing changed: the second report is still public.
  await page.goto(`/plate/${P.second}`)
  await expect(page.getByText(b.summary)).toBeVisible()
})

test('a plate whose last dispute was settled within 30 days is refused before any proof is stored', async ({ page }) => {
  const [a, b] = seeded[P.recent]
  // A dispute on report A, already resolved (kept) and the report public again.
  const first = newEmail('recent-first')
  const hash = sha256('654321')
  await rest('/rpc/create_dispute_code', { method: 'POST', body: JSON.stringify({ p_email: first, p_code_hash: hash }) })
  await rest('/rpc/check_dispute_code', { method: 'POST', body: JSON.stringify({ p_email: first, p_code_hash: hash }) })
  await rest('/rpc/submit_dispute', {
    method: 'POST',
    body: JSON.stringify({ p_email: first, p_report_id: a.id, p_reason: 'wrong_plate' }),
  })
  await rest(`/review_requests?report_id=eq.${a.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'kept' }) })
  await rest(`/reports?id=eq.${a.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'verified', contested_at: null }) })

  await page.goto(`/review?plate=${P.recent}&report=${b.id}`)
  await confirmEmail(page, newEmail('recent'))
  await page.getByRole('radio', { name: 'Vehicle was recently transferred / new owner or driver' }).check()
  const before = await proofObjects()
  await page.getByLabel('Proof photo (optional)').setInputFiles('e2e/fixtures/receipt.png')
  await sendDispute(page).click()
  await expect(page.getByRole('alert').filter({ hasText: 'A dispute for this plate was filed in the last 30 days.' })).toBeVisible()
  expect((await proofObjects()).sort()).toEqual(before.sort())
  await page.goto(`/plate/${P.recent}`)
  await expect(page.getByText(b.summary)).toBeVisible()
})

test('proof: 6 MB is refused before upload; a small PNG is stored privately for the dispute', async ({ page }) => {
  const [a] = seeded[P.proof]
  await page.goto(`/review?plate=${P.proof}&report=${a.id}`)
  await confirmEmail(page, newEmail('proof'))
  await page.getByRole('radio', { name: 'Matter was investigated and cleared by the TNVS platform' }).check()
  await expect(page.getByText("Cover any ID numbers before uploading. We don't need them.")).toBeVisible()

  const posts: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().startsWith('http://localhost:3000')) posts.push(r.url())
  })
  const proof = page.getByLabel('Proof photo (optional)')
  await proof.setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(6 * 1024 * 1024) })
  await expect(page.getByRole('alert').filter({ hasText: 'Proof photo must be 5 MB or smaller' })).toBeVisible()
  await sendDispute(page).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Proof photo must be 5 MB or smaller' })).toBeVisible()
  expect(posts).toEqual([])
  await expect(page.getByText(SUCCESS)).toHaveCount(0)

  const before = await proofObjects()
  await proof.setInputFiles('e2e/fixtures/receipt.png')
  await expect(page.getByText('Proof photo must be 5 MB or smaller')).toHaveCount(0)
  await sendDispute(page).click()
  await expect(page.getByRole('status').filter({ hasText: SUCCESS })).toBeVisible()

  const [row] = (await (await rest(`/review_requests?select=proof_path&report_id=eq.${a.id}`)).json()) as {
    proof_path: string
  }[]
  expect(row.proof_path).toMatch(/^[0-9a-f-]{36}\.png$/)
  const after = await proofObjects()
  expect(after).toContain(row.proof_path)
  expect(before).not.toContain(row.proof_path)
})

test('proof: a photo near the 5 MB limit gets through the server', async ({ page }) => {
  const [a] = seeded[P.bigProof]
  await page.goto(`/review?plate=${P.bigProof}&report=${a.id}`)
  await confirmEmail(page, newEmail('bigproof'))
  await page.getByRole('radio', { name: 'Entry contains unredacted personal information (name, face, or contact details)' }).check()
  const jpeg = Buffer.alloc(Math.floor(4.9 * 1024 * 1024))
  jpeg.set([0xff, 0xd8, 0xff, 0xe0])
  await page.getByLabel('Proof photo (optional)').setInputFiles({ name: 'deed.jpg', mimeType: 'image/jpeg', buffer: jpeg })
  await sendDispute(page).click()
  await expect(page.getByRole('status').filter({ hasText: SUCCESS })).toBeVisible()
  const [row] = (await (await rest(`/review_requests?select=proof_path&report_id=eq.${a.id}`)).json()) as {
    proof_path: string
  }[]
  expect(row.proof_path).toMatch(/^[0-9a-f-]{36}\.jpg$/)
})

test('an expired code is refused', async ({ page }) => {
  const [a] = seeded[P.expired]
  const email = newEmail('expired')
  await page.goto(`/review?plate=${P.expired}&report=${a.id}`)
  await sendCode(page, email)
  const code = await readCode(email)
  await rest(`/dispute_codes?email=eq.${encodeURIComponent(email)}`, {
    method: 'PATCH',
    body: JSON.stringify({ expires_at: new Date(Date.now() - 60_000).toISOString() }),
  })
  await confirmCode(page, code)
  await expect(page.getByRole('alert').filter({ hasText: CODE_FAILED })).toBeVisible()
  await expect(sendDispute(page)).toBeHidden()
})

test('the Dispute tab with no plate asks for a plate first', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dispute' }).click()
  await expect(page).toHaveURL(/\/review$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Request Record Review or Removal' })).toBeVisible()
  const plate = page.getByRole('textbox', { name: 'Plate number' })
  await expect(plate).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Contact email' })).toHaveCount(0)

  await plate.fill('ab')
  await page.getByRole('button', { name: 'Find reports' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Enter a valid plate number' })).toBeVisible()

  await page.getByRole('textbox', { name: 'Plate number' }).fill('dsp 1007')
  await page.getByRole('button', { name: 'Find reports' }).click()
  await expect(page).toHaveURL(`/review?plate=${P.lookup}`)
  await expect(page.getByRole('heading', { name: 'Which report?' })).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(1)
})

test('a report that is not on this plate is refused and the plate’s own reports are offered', async ({ page }) => {
  const other = seeded[P.card][1]
  await page.goto(`/review?plate=${P.lookup}&report=${other.id}`)
  const notFound = page.getByText("That report couldn't be found for this plate.")
  await expect(page.getByRole('alert').filter({ hasText: "That report couldn't be found for this plate." })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Which report?' })).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(1)

  // Picking one of this plate's reports clears the message, and it stays gone on the next step.
  await page.getByRole('radio').check()
  await expect(notFound).toHaveCount(0)
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Confirm your email' })).toBeVisible()
  await expect(notFound).toHaveCount(0)
})

test('Turnstile re-renders after client-side navigation away from and back to /review', async ({ page }) => {
  // Tall viewport: the footer link is on screen, so the click needs no scrolling while the widget settles.
  await page.setViewportSize({ width: 1280, height: 1200 })
  const [a] = seeded[P.lookup]
  const url = `/review?plate=${P.lookup}&report=${a.id}`
  await page.goto(url)
  await expect(page.getByRole('textbox', { name: 'Contact email' })).toBeVisible()

  // Leave via a client-side link (api.js stays loaded), then come back client-side.
  await page.getByRole('contentinfo').getByRole('link', { name: 'About' }).click()
  await expect(page).toHaveURL(/\/about$/)
  await page.evaluate((href) => {
    const next = (window as unknown as { next: { router: { push: (href: string) => void } } }).next
    next.router.push(href)
  }, url)
  await expect(page).toHaveURL(url)

  const email = newEmail('nav')
  await sendCode(page, email)
  expect(await readCode(email)).toMatch(/^\d{6}$/)
})

for (const scheme of ['light', 'dark'] as const) {
  test(`${scheme}: every step passes axe and fits 360px`, async ({ page }) => {
    const plate = scheme === 'light' ? P.axeLight : P.axeDark
    await page.emulateMedia({ colorScheme: scheme })
    await page.setViewportSize({ width: 360, height: 740 })
    const check = async (step: string) => {
      // The Turnstile widget is a third-party iframe we do not control.
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .exclude('iframe[src*="challenges.cloudflare.com"]')
        .analyze()
      const serious = violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
      expect(serious.map((v) => ({ step, id: v.id, n: v.nodes.map((x) => x.target.join(' ')) }))).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth), step).toBeLessThanOrEqual(360)
    }

    await page.goto('/review')
    await expect(page.getByRole('textbox', { name: 'Plate number' })).toBeVisible()
    await check('plate')

    await page.getByRole('textbox', { name: 'Plate number' }).fill(plate)
    await page.getByRole('button', { name: 'Find reports' }).click()
    await expect(page.getByRole('heading', { name: 'Which report?' })).toBeVisible()
    await check('pick report')

    await page.getByRole('radio').first().check()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Confirm your email' })).toBeVisible()
    await check('email')

    const email = newEmail(`axe-${scheme}`)
    await sendCode(page, email)
    await check('code')

    await confirmCode(page, await readCode(email))
    await expect(sendDispute(page)).toBeVisible()
    await check('reason and proof')

    await page.getByRole('radio', { name: 'Vehicle was recently transferred / new owner or driver' }).check()
    await sendDispute(page).click()
    await expect(page.getByRole('status').filter({ hasText: SUCCESS })).toBeVisible()
    await check('done')
  })
}
