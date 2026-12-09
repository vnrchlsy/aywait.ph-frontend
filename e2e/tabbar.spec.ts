import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'

function devPassword(): string {
  const env = readFileSync(path.resolve(process.cwd(), '../aywait.ph-backend/.env'), 'utf8')
  const m = env.match(/^DEV_USER_PASSWORD=(.*)$/m)
  if (!m) throw new Error('DEV_USER_PASSWORD not found in backend .env')
  return m[1].trim().replace(/^["']|["']$/g, '')
}

test('tab bar shows Check, Report, Dispute with Check current on home', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('link', { name: 'Check' })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('link', { name: 'Report' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Dispute' })).toBeVisible()
})

test('Dispute tab goes to /review and becomes current', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dispute' }).click()
  await expect(page).toHaveURL(/\/review/)
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dispute' }),
  ).toHaveAttribute('aria-current', 'page')
})

test('tab bar is hidden on /report', async ({ page }) => {
  await page.goto('/report')
  await page.getByLabel('Email').fill('passenger@aywait.test')
  await page.getByLabel('Password').fill(devPassword())
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Step 1 of 3').first()).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
})

test('tab bar is hidden on /review when a report is being disputed', async ({ page }) => {
  await page.goto('/review?report=00000000-0000-4000-8000-000000000000')
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
})

test('360px: no horizontal scroll and footer clears the tab bar', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const last = page.locator('footer a').last()
  const tabs = page.getByRole('navigation', { name: 'Main' })
  const lb = (await last.boundingBox())!
  const tb = (await tabs.boundingBox())!
  expect(lb.y + lb.height).toBeLessThanOrEqual(tb.y)
})
