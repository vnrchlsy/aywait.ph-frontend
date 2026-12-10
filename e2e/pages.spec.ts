import { test, expect } from '@playwright/test'

const pages = [
  { path: '/about', h1: 'About AyWait', link: 'About' },
  { path: '/privacy', h1: 'Privacy notice', link: 'Privacy' },
  { path: '/terms', h1: 'Terms of use', link: 'Terms' },
]

for (const { path, h1 } of pages) {
  test(`${path} loads with its heading`, async ({ page }) => {
    const res = await page.goto(path)
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible()
  })
}

test('footer links reach the static pages', async ({ page }) => {
  for (const { path, h1, link } of pages) {
    await page.goto('/')
    await page.getByRole('contentinfo').getByRole('link', { name: link }).click()
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible()
  }
})

test('privacy explains disputes, hiding and proof deletion', async ({ page }) => {
  await page.goto('/privacy')
  const main = page.locator('main')
  await expect(main).toContainText('dispute')
  await expect(main).toContainText('hidden while we review')
  await expect(main).toContainText('30 days')
  await expect(main).toContainText('needs an email')
})

test('terms name the three verdict tiers', async ({ page }) => {
  await page.goto('/terms')
  const main = page.locator('main')
  for (const tier of ['No reports yet', 'Reported', 'Flagged']) {
    await expect(main.getByText(tier, { exact: true })).toBeVisible()
  }
})

test('about explains disputes', async ({ page }) => {
  await page.goto('/about')
  const main = page.locator('main')
  await expect(main.getByRole('heading', { name: 'Think a report is wrong?' })).toBeVisible()
  await expect(main).toContainText('dispute')
  await expect(main).toContainText('48 hours')
})

test('the platform disclaimer is in the footer of every page', async ({ page }) => {
  for (const path of ['/', '/plate/ABC1234', '/review', '/about', '/privacy', '/terms']) {
    await page.goto(path)
    const footer = page.getByRole('contentinfo')
    await expect(footer.getByRole('heading', { name: 'Safe-Harbor & Platform Disclaimer' })).toBeVisible()
    await expect(footer).toContainText('not affiliated with, endorsed by, or operated by Grab, Angkas, Move It, JoyRide, Green GSM')
  }
})

test('no page copy uses an em dash', async ({ page }) => {
  for (const path of ['/', '/plate/ABC1234', '/plate/NAA9012', '/review?plate=ABC1234', '/about', '/privacy', '/terms']) {
    await page.goto(path)
    await expect(page.getByRole('heading').first()).toBeVisible()
    expect(await page.locator('body').innerText(), path).not.toContain('\u2014')
  }
})
