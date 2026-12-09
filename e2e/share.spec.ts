import { test, expect } from '@playwright/test'

test.describe('share trip alert', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

  test('copies the alert to the clipboard when share sheet is unavailable', async ({ page }) => {
    await page.goto('/')
    await page.getByText('Share my trip').click()
    await page.getByLabel('Plate of your ride').fill('abc 1234')
    await page.getByLabel('App').selectOption({ label: 'Angkas' })
    await page.getByLabel('Destination').fill('Ortigas')
    await page.getByRole('button', { name: 'Share alert' }).click()
    await expect(page.getByText('Copied. Paste it in Messenger or SMS.')).toBeVisible()
    const text = await page.evaluate(() => navigator.clipboard.readText())
    expect(text.startsWith('Sumakay ako sa Angkas, plate ABC 1234,')).toBe(true)
    expect(text).toContain('AyWait: 3 reports — ')
    expect(text).toContain('/plate/ABC1234')
  })

  test('does nothing when the share sheet is dismissed', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.share = () => Promise.reject(new DOMException('x', 'AbortError'))
    })
    await page.goto('/')
    await page.getByText('Share my trip').click()
    await page.getByLabel('Plate of your ride').fill('abc 1234')
    await page.getByRole('button', { name: 'Share alert' }).click()
    await expect(page.getByRole('button', { name: 'Share alert' })).toBeEnabled()
    await expect(page.getByText('Copied')).toHaveCount(0)
    await expect(page.getByText(/Couldn't|Enter a valid/)).toHaveCount(0)
  })

  test('rejects an empty plate', async ({ page }) => {
    await page.goto('/')
    await page.getByText('Share my trip').click()
    await page.getByRole('button', { name: 'Share alert' }).click()
    await expect(page.getByText('Enter a valid plate number')).toBeVisible()
  })
})
