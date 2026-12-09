import { test, expect, type Page } from '@playwright/test'

async function fillAndSend(page: Page, email: string, n: number) {
  await page.locator('select[name=reason]').selectOption('wrong_plate')
  await page.getByLabel('Message').fill(`This is not the right plate (${n}).`)
  await page.getByLabel('Your email').fill(email)
  // The Turnstile test key auto-passes; wait for a fresh token before sending.
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue('', { timeout: 20_000 })
  await page.getByRole('button', { name: 'Send request' }).click()
}

test('review request is prefilled and rate limited to 3 per email', async ({ page }) => {
  const email = `driver-${Date.now()}@example.com`
  await page.goto('/plate/ABC1234')
  await page.getByRole('link', { name: 'Request a review' }).click()
  await expect(page.getByLabel('Plate number')).toHaveValue('ABC1234')

  for (const n of [1, 2, 3]) {
    await fillAndSend(page, email, n)
    await expect(page.getByText("We'll review it")).toBeVisible()
    // Wait for the success state to clear and the widget to hand out a new token.
    await expect(page.getByRole('button', { name: 'Send request' })).toBeEnabled()
  }

  await fillAndSend(page, email, 4)
  await expect(page.getByText("You've sent 3 requests today. Try again tomorrow.")).toBeVisible()
})
