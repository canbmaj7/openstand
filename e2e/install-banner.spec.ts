import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
test.use({ userAgent: IPHONE, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

const played = (page: Page, days: string[]) =>
  page.evaluate((all) => {
    const totals = { seconds: 60, choruses: 1 }
    const entry = { ...totals, last: Date.now(), bpm: 120, keys: [0], days: Object.fromEntries(all.map((d) => [d, totals])) }
    localStorage.setItem('openstand:practice-log', JSON.stringify({ x: entry }))
  }, days)

test('says once how to put the app on the home screen, to someone who came back', async ({ page }) => {
  const banner = page.locator('.install-banner')
  await page.goto('/')
  await expect(page.locator('.phone-topbar')).toBeVisible()
  await expect(banner).toHaveCount(0)

  await played(page, ['2026-12-28'])
  await page.reload()
  await expect(page.locator('.phone-topbar')).toBeVisible()
  await expect(banner).toHaveCount(0)

  await played(page, ['2026-12-28', '2026-12-29'])
  await page.reload()
  await expect(banner).toContainText('In Safari, tap Share, then Add to Home Screen')
  const box = await banner.boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(390)

  await banner.getByRole('button', { name: 'Close' }).click()
  await expect(banner).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.phone-topbar')).toBeVisible()
  await expect(banner).toHaveCount(0)
})
