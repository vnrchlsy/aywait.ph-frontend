import { test, expect } from '@playwright/test'

const pages = [
  { path: '/about', h1: 'About AyWait', link: 'About' },
  { path: '/privacy', h1: 'Privacy notice', link: 'Privacy' },
  { path: '/terms', h1: 'Terms of use', link: 'Terms' },
]

for (const { path, h1 } of pages) {
  test(`${path} loads with its heading`, async ({ page }) => {
    const res = await page.goto(path)
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible()
  })
}

test('footer links reach the static pages', async ({ page }) => {
  for (const { path, h1, link } of pages) {
    await page.goto('/')
    await page.getByRole('contentinfo').getByRole('link', { name: link }).click()
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible()
  }
})
