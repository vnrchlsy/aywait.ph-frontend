import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import path from 'node:path'

function devPassword(): string {
  const env = readFileSync(path.resolve(process.cwd(), '../aywait.ph-backend/.env'), 'utf8')
  const m = env.match(/^DEV_USER_PASSWORD=(.*)$/m)
  if (!m) throw new Error('DEV_USER_PASSWORD not found in backend .env')
  return m[1].trim().replace(/^["']|["']$/g, '')
}

async function check(page: Page) {
  // The Turnstile widget is a third-party iframe we do not control.
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .exclude('iframe[src*="challenges.cloudflare.com"]')
    .analyze()
  const serious = violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
  expect(
    serious.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.failureSummary) })),
  ).toEqual([])
}

const urls = ['/', '/plate/ABC1234', '/review?plate=ABC1234', '/about', '/privacy', '/terms']

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} mode`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
    })

    for (const url of urls) {
      test(`${url} has no serious accessibility violations`, async ({ page }) => {
        await page.goto(url)
        // networkidle never settles on /review (Turnstile keeps polling); wait for the page content instead.
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
        if (url.startsWith('/review')) await expect(page.getByRole('heading', { name: 'Which report?' })).toBeVisible()
        await check(page)
      })
    }

    test('/report steps 1 to 3 have no serious accessibility violations', async ({ page }) => {
      await page.goto('/report')
      await page.getByLabel('Email').fill('passenger@aywait.test')
      await page.getByLabel('Password').fill(devPassword())
      await page.getByRole('button', { name: 'Sign in' }).click()
      await expect(page.getByText('Step 1 of 3').first()).toBeVisible()
      await check(page)

      await page.getByLabel('Plate number').fill('qwe 987')
      await page.getByLabel('Move It').check({ force: true })
      await page.getByRole('button', { name: 'Next', exact: true }).click()
      await expect(page.getByText('Step 2 of 3').first()).toBeVisible()
      await check(page)

      await page.getByLabel('Reckless driving').check({ force: true })
      await page.getByLabel('Summary').fill('Driver ignored the route and drove fast.')
      await page.getByRole('button', { name: 'Next', exact: true }).click()
      await expect(page.getByText('Step 3 of 3').first()).toBeVisible()
      await check(page)
    })
  })
}
