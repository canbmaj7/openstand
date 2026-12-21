import { expect, test } from '@playwright/test'

for (const width of [1000, 1280, 1440]) {
  test(`two chords in a bar stay inside its barlines at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 })
    await page.goto('/')
    await expect(page.locator('.bar-pair').first()).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const over = await page.locator('.bar-pair').evaluateAll((bars) =>
      bars.map((bar) => {
        const right = Math.max(...[...bar.querySelectorAll('.chord-main')].map((c) => c.getBoundingClientRect().right))
        return Math.round(right - bar.getBoundingClientRect().right)
      }),
    )
    expect(over.length).toBeGreaterThan(0)
    for (const px of over) expect(px).toBeLessThanOrEqual(0)
  })
}
