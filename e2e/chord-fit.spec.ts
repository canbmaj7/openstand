import { expect, test, testWithLibrary } from './fixtures'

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

for (const [font, symbols] of [['Plain', 'letters'], ['Handwritten', 'letters'], ['Plain', 'signs']]) {
  testWithLibrary(`the sheet fills its place and no chord meets a barline: ${font}, ${symbols}`, async ({ page }) => {
    await page.addInitScript(([f, s]) => {
      localStorage.setItem('openstand:chord-font', f)
      localStorage.setItem('openstand:chart-look', JSON.stringify({ symbols: s }))
    }, [font, symbols])
    await page.setViewportSize({ width: 1600, height: 956 })
    await page.goto('/')
    await expect(page.locator('.library-list .tune').first()).toBeVisible({ timeout: 20_000 })
    for (const title of ['A Ballad', 'Lush Life']) {
      await page.locator('.list-search input').fill(title)
      await page.locator('.library-list .tune').first().click()
      await expect(page.locator('.sheet-title')).toHaveText(title)
      await page.evaluate(() => document.fonts.ready)
      const seen = await page.evaluate(() => {
        const stage = document.querySelector('.stage')!
        const over = [...document.querySelectorAll('.sheet .bar[data-measure]')].flatMap((bar) =>
          [...bar.querySelectorAll('.chord-main')].filter((c) => c.getBoundingClientRect().right > bar.getBoundingClientRect().right).map((c) => c.textContent),
        )
        return { over, hangs: stage.scrollHeight - stage.clientHeight, share: document.querySelector('.sheet')!.clientWidth / stage.clientWidth }
      })
      expect(seen.over).toEqual([])
      expect(seen.hangs).toBeLessThanOrEqual(1)
      expect(seen.share).toBeGreaterThan(0.9)
    }
  })
}

test('while a tune is written its chords are no larger than when it is read, and it is seen whole', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 956 })
  await page.goto('/')
  const size = () => page.locator('.sheet .chord').first().evaluate((c) => parseFloat(getComputedStyle(c).fontSize))
  await expect(page.locator('.sheet .chord').first()).toBeVisible()
  const read = await size()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(page.locator('.editor')).toBeVisible()
  expect(await size()).toBeLessThanOrEqual(read + 1)
  expect(await page.locator('.stage').evaluate((s) => s.scrollHeight - s.clientHeight)).toBeLessThanOrEqual(1)
})
