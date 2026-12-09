import { test, expect, type Page } from '@playwright/test'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'

function devPassword(): string {
  const env = readFileSync(path.resolve(process.cwd(), '../aywait.ph-backend/.env'), 'utf8')
  const m = env.match(/^DEV_USER_PASSWORD=(.*)$/m)
  if (!m) throw new Error('DEV_USER_PASSWORD not found in backend .env')
  return m[1].trim().replace(/^["']|["']$/g, '')
}

async function queryReports(plate: string) {
  const out = execSync('pnpm --dir ../aywait.ph-backend exec supabase status -o env', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  const get = (k: string) => out.match(new RegExp(`^${k}="?([^"\\n]*)"?$`, 'm'))?.[1] ?? ''
  const key = get('SERVICE_ROLE_KEY')
  const res = await fetch(
    `${get('API_URL')}/rest/v1/reports?plate=eq.${plate}&select=plate,status,evidence_path,submitted_by`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } },
  )
  expect(res.ok).toBe(true)
  return (await res.json()) as {
    plate: string
    status: string
    evidence_path: string
    submitted_by: string
  }[]
}

async function signInPassenger(page: Page, url = '/report') {
  await page.goto(url)
  await page.getByLabel('Email').fill('passenger@aywait.test')
  await page.getByLabel('Password').fill(devPassword())
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('button', { name: 'Submit report' })).toBeVisible()
}

async function fillForm(page: Page, file: string) {
  await page.locator('select[name=platform]').selectOption('angkas')
  await page.getByLabel('Plate number').fill('qwe 987')
  await page.getByLabel('Reckless driving').check()
  await page.getByLabel('Summary').fill('Driver ignored the route and drove fast.')
  await page.getByLabel('Booking screenshot').setInputFiles(path.resolve(process.cwd(), 'e2e/fixtures', file))
  await page.getByLabel(/I confirm this report is true/).check()
}

test('logged out /report shows Google sign-in', async ({ page }) => {
  await page.goto('/report')
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await expect(page.getByText('Dev sign-in')).toBeVisible()
})

test('failed sign-in callback shows an error', async ({ page }) => {
  await page.goto('/report?error=signin')
  await expect(page.getByText("Sign-in didn't work. Try again.")).toBeVisible()
})

test('passenger submits a report that stays pending', async ({ page }) => {
  await signInPassenger(page)
  await fillForm(page, 'receipt.png')
  await page.getByRole('button', { name: 'Submit report' }).click()
  await expect(page.getByText('Your report is in review')).toBeVisible()

  await page.goto('/plate/QWE987')
  await expect(page.getByText('No reports for this plate yet')).toBeVisible()

  const reports = await queryReports('QWE987')
  expect(reports).toHaveLength(1)
  const r = reports[0]
  expect(r.status).toBe('pending')
  expect(r.evidence_path).toMatch(new RegExp(`^${r.submitted_by}/[0-9a-f-]+\\.png$`))
})

test('non-image evidence is rejected inline', async ({ page }) => {
  await signInPassenger(page)
  await fillForm(page, 'doc.pdf')
  await page.getByRole('button', { name: 'Submit report' }).click()
  await expect(page.getByText('Upload a PNG, JPG, WebP or HEIC screenshot')).toBeVisible()
  await expect(page.getByText('Your report is in review')).toHaveCount(0)
})

test('sign-in from a prefilled report link keeps the plate', async ({ page }) => {
  await signInPassenger(page, '/report?plate=qwe-987')
  await expect(page).toHaveURL(/\/report\?plate=QWE987$/)
  await expect(page.getByLabel('Plate number')).toHaveValue('QWE987')
})

test('signed-in passenger can sign out from the header', async ({ page }) => {
  await signInPassenger(page)
  await page.getByRole('banner').getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(0)
  await page.goto('/report')
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
})
