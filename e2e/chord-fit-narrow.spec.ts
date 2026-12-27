import { expect, testWithLibrary as test } from './fixtures'

// With the library, not the tests' own tunes
test.use({ storageState: { cookies: [], origins: [] } })

test('eight bars to a row, a time signature and long symbols stay inside the barlines', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox', { name: 'Search tunes' }).fill('charade mancini')
  await page.locator('.library-list .tune', { hasText: 'Charade' }).click({ timeout: 30_000 })
  await expect(page.locator('.sheet-title')).toHaveText('Charade')
  await page.evaluate(() => document.fonts.ready)
  const over = await page.locator('.bar').evaluateAll((bars) =>
    bars.flatMap((bar) => [...bar.querySelectorAll('.chord-main')].map((c) => Math.round(c.getBoundingClientRect().right - bar.getBoundingClientRect().right))),
  )
  expect(over.length).toBeGreaterThan(20)
  expect(Math.max(...over)).toBeLessThanOrEqual(0)
})
