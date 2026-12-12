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
