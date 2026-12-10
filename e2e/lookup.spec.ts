import { test, expect } from '@playwright/test'

test('searching a plate shows its public reports', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Plate number').fill('abc-1234')
  await page.getByRole('button', { name: 'Check' }).click()
  await expect(page.getByRole('banner').getByText('AYWAIT.PH', { exact: true })).toBeVisible()
  await expect(page).toHaveURL(/\/plate\/ABC1234$/)
  await expect(page.getByText('3 passenger reports about this plate')).toBeVisible()
  await expect(page.getByText('Verified booking').first()).toBeVisible()
  await expect(page.getByText('From a public post').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'View post' }).first()).toHaveAttribute(
    'rel',
    'noopener noreferrer nofollow',
  )
  await expect(page.getByRole('link', { name: 'Dispute or Request Review', exact: true })).toHaveAttribute(
    'href',
    '/review?plate=ABC1234',
  )
})

test('each report links to a review request for that report', async ({ page }) => {
  await page.goto('/plate/ABC1234')
  const links = page.getByRole('link', { name: 'Dispute this report' })
  await expect(links).toHaveCount(3)
  await expect(links.first()).toHaveAttribute('href', /^\/review\?plate=ABC1234&report=[0-9a-f-]{36}$/)
})

test('plate-count API rejects malformed encoding with 400', async ({ request }) => {
  const res = await request.get('/api/plate-count/%25E0%25A4%25A')
  expect(res.status()).toBe(400)
})

test('non-canonical plate URL redirects', async ({ page }) => {
  await page.goto('/plate/abc%201234')
  await expect(page).toHaveURL(/\/plate\/ABC1234$/)
})

test('plate with no reports shows empty copy and no verdict', async ({ page }) => {
  await page.goto('/plate/NAA9012')
  await expect(page.getByText('No reports yet')).toBeVisible()
  await expect(page.locator('body')).not.toContainText(/clean/i)
  // The only allowed "safe" is the disclaimer itself; nothing else may call the driver safe.
  // (main only: the site footer's Safe-Harbor disclaimer is about the platform, not a driver)
  const text = (await page.locator('main').innerText()).replace(/doesn't mean the driver is safe/i, '')
  expect(text).not.toMatch(/\bsafe\b/i)
})

test('pending reports are not public', async ({ page }) => {
  await page.goto('/plate/DEF4321')
  await expect(page.getByText('No reports yet')).toBeVisible()
})

test('invalid plates show an error with HTTP 200', async ({ page }) => {
  for (const path of ['/plate/AB', '/plate/%F0%9F%98%80']) {
    const res = await page.goto(path)
    expect(res?.status()).toBe(200)
    await expect(page.getByText('Enter a valid plate number')).toBeVisible()
  }
})
