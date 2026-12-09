import { test, expect } from '@playwright/test'

test('home shows the tagline', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Pause muna bago sumakay.' })).toBeVisible()
})

test('home offers both paths', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible()
  const report = page.getByRole('link', { name: 'Report a ride' })
  await expect(report).toBeVisible()
  await expect(report).toHaveAttribute('href', '/report')
})

test('home shows the monthly report count', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/new reports? this month/)).toBeVisible()
})

test('share my trip opens from the details row', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Share alert' })).not.toBeVisible()
  await page.getByText('Share my trip').click()
  await expect(page.getByRole('button', { name: 'Share alert' })).toBeVisible()
})

test('home explains how reports are moderated and links to About', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/Passenger reports are checked before they go live/)).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'How AyWait works' })).toHaveAttribute('href', '/about')
})
