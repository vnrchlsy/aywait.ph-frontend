import { test, expect, type Page } from '@playwright/test'

// Next keeps previously visited routes mounted but hidden, so scope everything to the visible review form.
const reviewForm = (page: Page) => page.locator('form:visible', { has: page.locator('select[name=reason]') })

async function fillAndSend(page: Page, email: string, n: number) {
  const form = reviewForm(page)
  await form.locator('select[name=reason]').selectOption('wrong_plate')
  await form.getByLabel('Message').fill(`This is not the right plate (${n}).`)
  await form.getByLabel('Your email').fill(email)
  // The Turnstile test key auto-passes; wait for a fresh token before sending.
  await expect(form.locator('input[name="cf-turnstile-response"]')).not.toHaveValue('', { timeout: 20_000 })
  await form.getByRole('button', { name: 'Send request' }).click()
}

test('review request is prefilled and rate limited to 3 per email', async ({ page }) => {
  const email = `driver-${Date.now()}@example.com`
  await page.goto('/plate/ABC1234')
  await page.getByRole('link', { name: 'Request a review', exact: true }).click()
  await expect(reviewForm(page).getByLabel('Plate number')).toHaveValue('ABC1234')

  for (const n of [1, 2, 3]) {
    await fillAndSend(page, email, n)
    await expect(page.getByText("We'll review it").filter({ visible: true })).toBeVisible()
    // Wait for the success state to clear and the widget to hand out a new token.
    await expect(page.getByRole('button', { name: 'Send request' })).toBeEnabled()
  }

  await fillAndSend(page, email, 4)
  await expect(page.getByText("You've sent 3 requests today. Try again tomorrow.")).toBeVisible()
})

test('widget re-renders after client-side navigation away from and back to /review', async ({ page }) => {
  // Tall viewport: the footer link is on screen, so the click needs no scrolling while the widget settles.
  await page.setViewportSize({ width: 1280, height: 1200 })
  const email = `nav-${Date.now()}@example.com`
  await page.goto('/plate/ABC1234')
  await page.getByRole('link', { name: 'Request a review', exact: true }).click()
  await expect(reviewForm(page).getByLabel('Plate number')).toHaveValue('ABC1234')

  // Leave via a client-side link (api.js stays loaded), then come back client-side.
  await page.getByRole('contentinfo').getByRole('link', { name: 'About' }).click()
  await expect(page).toHaveURL(/\/about$/)
  await page.evaluate(() => {
    const next = (window as unknown as { next: { router: { push: (href: string) => void } } }).next
    next.router.push('/review?plate=ABC1234')
  })
  await expect(page).toHaveURL(/\/review\?plate=ABC1234$/)
  await expect(reviewForm(page).getByLabel('Plate number')).toHaveValue('ABC1234')

  await fillAndSend(page, email, 1)
  await expect(page.getByText("We'll review it").filter({ visible: true })).toBeVisible()
})

test('review request about one report from the plate page', async ({ page }) => {
  const email = `report-${Date.now()}@example.com`
  await page.goto('/plate/ABC1234')
  await page.getByRole('link', { name: 'Request a review of this report' }).first().click()
  await expect(page).toHaveURL(/\/review\?plate=ABC1234&report=[0-9a-f-]{36}$/)
  await expect(page.getByText('About one report')).toBeVisible()
  await expect(reviewForm(page).getByLabel('Plate number')).toHaveValue('ABC1234')

  await fillAndSend(page, email, 1)
  await expect(page.getByText("We'll review it").filter({ visible: true })).toBeVisible()
})

test('review request for a report on another plate is rejected', async ({ page }) => {
  const email = `mismatch-${Date.now()}@example.com`
  await page.goto('/plate/ABC1234')
  const href = await page.getByRole('link', { name: 'Request a review of this report' }).first().getAttribute('href')
  const reportId = new URL(href!, 'http://x').searchParams.get('report')
  await page.goto(`/review?plate=XYZ5678&report=${reportId}`)
  await expect(page.getByText('About one report')).toBeVisible()

  await fillAndSend(page, email, 1)
  await expect(page.getByText("That report couldn't be found for this plate.")).toBeVisible()
  await expect(page.getByText("We'll review it")).toHaveCount(0)
})
