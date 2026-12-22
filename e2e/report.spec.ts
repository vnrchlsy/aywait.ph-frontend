import { test, expect, type Page } from '@playwright/test'
import { execSync } from 'node:child_process'
import path from 'node:path'
import { devPassword } from './helpers'

async function queryReports(plate: string) {
  const out = execSync('pnpm --dir ../aywait.ph-backend exec supabase status -o env', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  const get = (k: string) => out.match(new RegExp(`^${k}="?([^"\\n]*)"?$`, 'm'))?.[1] ?? ''
  const key = get('SERVICE_ROLE_KEY')
  const res = await fetch(
    `${get('API_URL')}/rest/v1/reports?plate=eq.${plate}&select=plate,platform,status,evidence_path,submitted_by`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } },
  )
  expect(res.ok).toBe(true)
  return (await res.json()) as {
    plate: string
    platform: string
    status: string
    evidence_path: string
    submitted_by: string
  }[]
}

async function downloadEvidence(p: string): Promise<Buffer> {
  const out = execSync('pnpm --dir ../aywait.ph-backend exec supabase status -o env', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  const get = (k: string) => out.match(new RegExp(`^${k}="?([^"\\n]*)"?$`, 'm'))?.[1] ?? ''
  const key = get('SERVICE_ROLE_KEY')
  const res = await fetch(`${get('API_URL')}/storage/v1/object/authenticated/evidence/${p}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  })
  expect(res.ok).toBe(true)
  return Buffer.from(await res.arrayBuffer())
}

async function signInPassenger(page: Page, url = '/report') {
  await page.goto(url)
  await page.getByLabel('Email').fill('passenger@aywait.test')
  await page.getByLabel('Password').fill(devPassword())
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Step 1 of 3').first()).toBeVisible()
}

const fixture = (file: string) => path.resolve(process.cwd(), 'e2e/fixtures', file)

async function fillRide(page: Page) {
  await page.getByLabel('Plate number').fill('qwe 987')
  await page.getByLabel('Green GSM').check({ force: true })
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('Step 2 of 3').first()).toBeVisible()
}

async function fillWhatHappened(page: Page) {
  await page.getByLabel('Reckless driving').check({ force: true })
  await page.getByLabel('Summary').fill('Driver ignored the route and drove fast.')
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('Step 3 of 3').first()).toBeVisible()
}

async function fillForm(page: Page, file: string) {
  await fillRide(page)
  await fillWhatHappened(page)
  await page.getByLabel('Booking screenshot').setInputFiles(fixture(file))
  await page.getByLabel(/^Passenger Attestation: I confirm that this submission/).check()
}

test('logged out /report shows Google sign-in', async ({ page }) => {
  await page.goto('/report')
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await expect(page.getByText('Dev sign-in')).toBeVisible()
})

test('failed sign-in callback shows an error', async ({ page }) => {
  await page.goto('/report?error=signin')
  await expect(page.getByText("Sign-in didn't work. Try again.")).toBeVisible()
})

test('passenger submits a report that stays pending', async ({ page }) => {
  await signInPassenger(page)
  await fillForm(page, 'receipt.png')
  const attestation = page.locator('label').filter({ has: page.locator('input[name="attested"]') })
  await expect(attestation).toContainText('I agree to the Terms of use')
  await expect(attestation.getByRole('link', { name: 'Terms of use' })).toHaveAttribute('href', '/terms')
  await page.getByRole('button', { name: 'Send report' }).click()
  await expect(page).toHaveURL(/\/report\/sent\?plate=QWE987/)
  await expect(page.getByRole('heading', { name: 'Salamat! Your report is in.' })).toBeVisible()

  await expect(page.getByRole('region', { name: 'Need help now?' }).getByRole('link', { name: '911' })).toHaveAttribute('href', 'tel:911')

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Salamat! Your report is in.' })).toBeVisible()
  expect(await queryReports('QWE987')).toHaveLength(1)

  await page.goto('/plate/QWE987')
  await expect(page.getByText('No reports yet')).toBeVisible()

  const reports = await queryReports('QWE987')
  expect(reports).toHaveLength(1)
  const r = reports[0]
  expect(r.status).toBe('pending')
  expect(r.platform).toBe('green_gsm')
  expect(r.evidence_path).toMatch(new RegExp(`^${r.submitted_by}/[0-9a-f-]+\\.png$`))
})

test('picking Harassment shows where to get help; time and area are marked private', async ({ page }) => {
  await signInPassenger(page)
  await expect(page.getByText('Only moderators see the time and area.')).toBeVisible()
  await fillRide(page)
  const help = page.getByRole('region', { name: "We're sorry this happened. It's not your fault." })
  await expect(help).toHaveCount(0)
  await page.getByLabel('Harassment').check({ force: true })
  await expect(help).toContainText('Women and Children Protection Desk')
  await page.getByLabel('Harassment').uncheck({ force: true })
  await expect(help).toHaveCount(0)
})

test('a report can skip the summary, and the screenshot loses its hidden data before upload', async ({ page }) => {
  await signInPassenger(page)
  await page.getByLabel('Plate number').fill('1301-00000123456')
  await page.getByLabel('Grab').check({ force: true })
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await page.getByLabel('Reckless driving').check({ force: true })
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('Step 3 of 3').first()).toBeVisible()

  // A real JPEG carrying an EXIF block with a marker where a phone would put its location.
  const jpeg = Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement('canvas')
      c.width = c.height = 32
      c.getContext('2d')!.fillRect(0, 0, 32, 32)
      return c.toDataURL('image/jpeg').split(',')[1]
    }),
    'base64',
  )
  const body = Buffer.from('Exif\0\0GPS-SECRET-14.5995')
  const exif = Buffer.concat([Buffer.from([0xff, 0xe1, 0, body.length + 2]), body])
  const withExif = Buffer.concat([jpeg.subarray(0, 2), exif, jpeg.subarray(2)])
  await page.getByLabel('Booking screenshot').setInputFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: withExif })
  await page.getByLabel(/^Passenger Attestation/).check()
  await page.getByRole('button', { name: 'Send report' }).click()
  await expect(page).toHaveURL(/\/report\/sent\?plate=130100000123456/)

  const [r] = await queryReports('130100000123456')
  const stored = await downloadEvidence(r.evidence_path)
  expect(stored.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]))
  expect(stored.includes('GPS-SECRET')).toBe(false)
  expect(stored.includes('Exif')).toBe(false)
})

test('a file that is not really an image is refused before upload', async ({ page }) => {
  await signInPassenger(page)
  await fillRide(page)
  await fillWhatHappened(page)
  await page.getByLabel('Booking screenshot').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('nope') })
  await page.getByLabel(/^Passenger Attestation/).check()
  await page.getByRole('button', { name: 'Send report' }).click()
  await expect(page.getByText("Couldn't read that image.")).toBeVisible()
})

test('non-image evidence is rejected inline', async ({ page }) => {
  await signInPassenger(page)
  await fillForm(page, 'doc.pdf')
  await page.getByRole('button', { name: 'Send report' }).click()
  await expect(page.getByText('Upload a PNG, JPG, WebP or HEIC screenshot')).toBeVisible()
  await expect(page.getByText('Step 3 of 3').first()).toBeVisible()
  await expect(page).toHaveURL(/\/report$/)
})

test('Next on step 1 with an empty plate shows an error and stays', async ({ page }) => {
  await signInPassenger(page)
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('Enter a valid plate number')).toBeVisible()
  await expect(page.getByText('Step 1 of 3').first()).toBeVisible()
})

test('Enter in the plate field goes to step 2 and creates no report', async ({ page }) => {
  await signInPassenger(page)
  await page.getByLabel('Plate number').fill('enr 4321')
  await page.getByLabel('Move It').check({ force: true })
  await page.getByLabel('Plate number').press('Enter')
  await expect(page.getByText('Step 2 of 3').first()).toBeVisible()
  await expect(page).toHaveURL(/\/report$/)
  expect(await queryReports('ENR4321')).toHaveLength(0)
})

test('a chosen screenshot survives Back and Next', async ({ page }) => {
  await signInPassenger(page)
  await fillRide(page)
  await fillWhatHappened(page)
  await page.getByLabel('Booking screenshot').setInputFiles(fixture('receipt.png'))
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByText('Step 2 of 3').first()).toBeVisible()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('Step 3 of 3').first()).toBeVisible()
  const count = await page.getByLabel('Booking screenshot').evaluate((el) => (el as HTMLInputElement).files?.length)
  expect(count).toBe(1)
})

test('plate prefills from the link', async ({ page }) => {
  await signInPassenger(page, '/report?plate=abc-1234')
  await expect(page.getByLabel('Plate number')).toHaveValue('ABC1234')
})

test('sign-in from a prefilled report link keeps the plate', async ({ page }) => {
  await signInPassenger(page, '/report?plate=qwe-987')
  await expect(page).toHaveURL(/\/report\?plate=QWE987$/)
  await expect(page.getByLabel('Plate number')).toHaveValue('QWE987')
})

test('signed-in passenger can sign out from the header', async ({ page }) => {
  await signInPassenger(page)
  await page.getByRole('banner').getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(0)
  await page.goto('/report')
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
})

test('thank-you page without a plate shows the generic line', async ({ page }) => {
  await page.goto('/report/sent')
  await expect(page.getByRole('heading', { name: 'Salamat! Your report is in.' })).toBeVisible()
  await expect(page.getByText('You just helped the next passenger.', { exact: true })).toBeVisible()
})

test('thank-you page ignores an invalid plate and never echoes it', async ({ page }) => {
  await page.goto('/report/sent?plate=%3Cscript%3Ealert(1)%3C%2Fscript%3E')
  await expect(page.getByText('You just helped the next passenger.', { exact: true })).toBeVisible()
  await expect(page.getByText(/script/i)).toHaveCount(0)
})

test('Tell a friend copies the site link when the share sheet is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    // @ts-expect-error force the clipboard fallback
    delete Navigator.prototype.share
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
  })
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/report/sent?plate=QWE987')
  await expect(page.getByText('QWE987').first()).toBeVisible()
  await page.getByRole('button', { name: 'Tell a friend about AyWait' }).click()
  await expect(page.getByRole('status')).toHaveText('Link copied')
  const text = await page.evaluate(() => navigator.clipboard.readText())
  expect(text).not.toContain('QWE987')
  expect(new URL(text).pathname).toBe('/')
})

test('closing a started report asks Keep editing / Discard', async ({ page }) => {
  await signInPassenger(page, '/report?plate=ABC1234')
  await page.getByLabel('Move It').check({ force: true })
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await page.getByLabel('Summary').fill('Driver took a long detour.')

  await page.getByRole('button', { name: 'Close' }).click()
  const dialog = page.getByRole('alertdialog', { name: 'Discard this report?' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Keep editing' })).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/\/report/)

  await page.getByRole('button', { name: 'Close' }).click()
  await dialog.getByRole('button', { name: 'Keep editing' }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/\/report/)
  await expect(page.getByLabel('Summary')).toHaveValue('Driver took a long detour.')

  await page.getByRole('button', { name: 'Close' }).click()
  await dialog.getByRole('button', { name: 'Discard' }).click()
  await expect(page).toHaveURL(/\/plate\/ABC1234$/)
})

test('closing an untouched report leaves without asking', async ({ page }) => {
  await signInPassenger(page)
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('the step 3 recap shows a formatted date', async ({ page }) => {
  await signInPassenger(page)
  await fillRide(page)
  await fillWhatHappened(page)
  await expect(page.getByText(/QWE 987 · Green GSM · [A-Z][a-z]{2} \d{1,2}, \d{4}/)).toBeVisible()
})

test('Next never sends the report: step 3 opens without an error, and only Send report submits', async ({ page }) => {
  await signInPassenger(page)
  await page.getByLabel('Plate number').fill('nxt 4321')
  await page.getByLabel('Move It').check({ force: true })
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await fillWhatHappened(page)
  await expect(page.getByText('Tick the attestation before you send')).toHaveCount(0)

  // Everything filled in and the box ticked: going Back and pressing Next must only change the step.
  await page.getByLabel('Booking screenshot').setInputFiles(fixture('receipt.png'))
  await page.getByLabel(/^Passenger Attestation/).check()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('Step 3 of 3').first()).toBeVisible()
  await page.waitForTimeout(1500)
  await expect(page).toHaveURL(/\/report$/)
  expect(await queryReports('NXT4321')).toHaveLength(0)

  // Without the tick, Send explains itself and sends nothing.
  await page.getByLabel(/^Passenger Attestation/).uncheck()
  await page.getByRole('button', { name: 'Send report' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Tick the attestation before you send' })).toBeVisible()
  expect(await queryReports('NXT4321')).toHaveLength(0)
})
