import { test, expect } from '@playwright/test'

test('home shows the tagline', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Pause muna bago sumakay' })).toBeVisible()
})

test('home explains how reports are moderated and links to About', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/Passenger reports are checked before they go live/)).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'How AyWait works' })).toHaveAttribute('href', '/about')
})
