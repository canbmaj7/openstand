import { expect, test } from '@playwright/test'

// With the library, not the tests' own tunes
test.use({ storageState: { cookies: [], origins: [] } })

test('between the library and the play panel the chords stay readable and in their bars', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet-title')).toHaveText('Autumn Leaves')
  await page.evaluate(() => document.fonts.ready)
  for (const width of [960, 1024, 1200, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    const chords = () =>
      page.locator('.bar .chord-main').evaluateAll((all) =>
        all.map((el) => ({ size: parseFloat(getComputedStyle(el).fontSize), over: el.getBoundingClientRect().right - el.closest('.bar')!.getBoundingClientRect().right })),
      )
    await expect.poll(async () => Math.min(...(await chords()).map((c) => c.size)), { message: `${width}px` }).toBeGreaterThanOrEqual(18)
    expect(Math.max(...(await chords()).map((c) => c.over)), `${width}px`).toBeLessThanOrEqual(1)
  }
})
