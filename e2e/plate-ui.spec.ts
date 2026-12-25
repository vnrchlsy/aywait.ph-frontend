import { test, expect } from '@playwright/test'

test('plate page has the sticky Report a ride link and a source label', async ({ page }) => {
  await page.goto('/plate/ABC1234')
  const report = page.getByRole('link', { name: 'Report a ride' })
  await expect(report).toBeVisible()
  await expect(report).toHaveAttribute('href', '/report?plate=ABC1234')
  await expect(page.getByText('Booking checked').first()).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(/Plate ABC 1234/)
})

test('plate page does not scroll sideways at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/plate/ABC1234')
  await expect(page.getByText('Booking checked').first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})

test('empty plate shows the neutral copy and the report link', async ({ page }) => {
  await page.goto('/plate/ZZZ999')
  await expect(page.getByText('No reports yet')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Report a ride' })).toBeVisible()
  // Nothing to dispute, so no dispute button.
  await expect(page.getByRole('main').getByRole('link', { name: /Dispute/ })).toHaveCount(0)
})

test('the sticky bar stays at the viewport bottom and never covers footer links or the last card', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 })
  await page.goto('/plate/ABC1234')
  const bar = page.getByRole('link', { name: 'Report a ride' })
  await expect(bar).toBeVisible()
  const box = await bar.boundingBox()
  expect(box!.y + box!.height).toBeLessThanOrEqual(500)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const about = await page.getByRole('contentinfo').getByRole('link', { name: 'About' }).boundingBox()
  const bar2 = await bar.boundingBox()
  expect(about!.y).toBeGreaterThanOrEqual(bar2!.y + bar2!.height)
  const lastReview = await page
    .getByRole('link', { name: 'Dispute this report' })
    .last()
    .boundingBox()
  expect(lastReview!.y + lastReview!.height).toBeLessThanOrEqual(bar2!.y)
})

for (const wide of ['WWWWWWWW', '130100000123456']) test(`plate ${wide} stays inside its border at 360px`, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto(`/plate/${wide}`)
  const plate = page.getByRole('heading', { level: 1 }).getByRole('img')
  await expect(plate).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  const overflow = await plate.evaluate((el) => {
    const text = el.querySelector('[aria-hidden]:last-child') as HTMLElement
    return text.scrollWidth - text.clientWidth
  })
  expect(overflow).toBeLessThanOrEqual(0)
})
