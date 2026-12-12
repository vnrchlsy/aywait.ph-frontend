import { test, expect } from '@playwright/test'

test.describe('search engines', () => {
  test('robots.txt blocks the report and dispute flows but not public pages', async ({ request }) => {
    const res = await request.get('/robots.txt')
    expect(res.status()).toBe(200)
    const body = await res.text()
    expect(body).toContain('Disallow: /report')
    expect(body).toContain('Disallow: /review')
    // Plate pages must stay crawlable so crawlers can see their noindex tag.
    expect(body).not.toContain('Disallow: /plate')
    expect(body).not.toMatch(/^Disallow: \/\s*$/m)
  })

  test('plate pages tell search engines not to index them', async ({ page }) => {
    await page.goto('/plate/ABC1234')
    const robots = page.locator('meta[name="robots"]')
    await expect(robots).toHaveAttribute('content', /noindex/)
    await expect(robots).toHaveAttribute('content', /nofollow/)
  })

  test('the home page stays indexable', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0)
  })
})

test.describe('launch wording', () => {
  test('terms are final and cover the launch clauses', async ({ page }) => {
    await page.goto('/terms')
    const main = page.locator('main')
    await expect(main).not.toContainText('Draft')
    for (const text of ['[OPERATOR NAME]', '[LAUNCH DATE]', '18 or older', '911', '18 months', 'laws of the Philippines', 'trademarks']) {
      await expect(main, text).toContainText(text)
    }
  })

  test('privacy names the controller and covers drivers', async ({ page }) => {
    await page.goto('/privacy')
    const main = page.locator('main')
    await expect(main).not.toContainText('Draft')
    for (const text of [
      '[OPERATOR NAME]',
      'Data Protection Officer',
      'legitimate interest',
      'drivers and vehicle owners',
      'outside the Philippines',
      'National Privacy Commission',
      '18 months',
      'tracking cookies',
      'cookies needed to keep you signed in and to run the bot check on the dispute form',
    ]) {
      await expect(main, text).toContainText(text)
    }
  })

  test('the plate page notice says old reports are not shown', async ({ page }) => {
    await page.goto('/plate/ABC1234')
    await expect(page.getByRole('region', { name: 'Community Trip Log Notice' })).toContainText('older than 18 months')
  })

  test('about says old reports are not shown', async ({ page }) => {
    await page.goto('/about')
    await expect(page.locator('main')).toContainText('older than 18 months')
  })
})

test('sign-in asks for 18+ and agreement to the terms', async ({ page }) => {
  await page.goto('/report')
  const line = page.getByText("By continuing you confirm you're 18 or older and agree to the")
  await expect(line).toBeVisible()
  await expect(line.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
  await expect(line.getByRole('link', { name: 'Privacy notice' })).toHaveAttribute('href', '/privacy')
})
