import { test, expect } from '@playwright/test'

for (const path of ['/', '/plate/ABC1234']) {
  test(`${path} has a generic link preview`, async ({ page, request }) => {
    await page.goto(path)
    const og = (p: string) => page.locator(`meta[property="og:${p}"]`)
    await expect(og('title')).toHaveAttribute('content', 'AyWait PH')
    await expect(og('image:alt')).toHaveAttribute('content', /Pause muna bago sumakay/)
    // The preview never names a plate or a count, even when a plate page is shared.
    const all = await page.locator('meta[property^="og:"], meta[name^="twitter:"]').evaluateAll((els) => els.map((e) => e.getAttribute('content')).join(' '))
    expect(all).not.toMatch(/ABC ?1234|\breports?\b/i)
    const image = await request.get((await og('image').getAttribute('content'))!)
    expect(image.status()).toBe(200)
    expect(image.headers()['content-type']).toBe('image/png')
  })
}

test('the sign-in terms read as a sentence', async ({ page }) => {
  await page.goto('/report')
  await expect(page.getByText(/agree to the Terms and Privacy notice\./)).toBeVisible()
})

test('the site has its own tab and home-screen icons', async ({ page, request }) => {
  await page.goto('/')
  for (const rel of ['icon', 'apple-touch-icon']) {
    const href = await page.locator(`link[rel="${rel}"]`).first().getAttribute('href')
    expect((await request.get(href!)).status()).toBe(200)
  }
})
