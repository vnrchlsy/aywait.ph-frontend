import { test, expect } from '@playwright/test'

test('home shows the tagline', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Pause muna bago sumakay' })).toBeVisible()
})
