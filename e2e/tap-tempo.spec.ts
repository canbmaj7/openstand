import { expect, test, type Locator, type Page } from './fixtures'

const tapButton = (page: Page) => page.getByRole('button', { name: /Tap tempo/ })

// Taps on a fake clock: the time between taps is exact, however busy the machine running the test is
async function paceClicks(button: Locator, count: number, intervalMs: number) {
  for (let i = 0; i < count; i++) {
    if (i > 0) await button.page().clock.runFor(intervalMs)
    await button.click()
  }
}

async function paceKeys(page: Page, keys: string[], intervalMs: number) {
  for (let i = 0; i < keys.length; i++) {
    if (i > 0) await page.clock.runFor(intervalMs)
    await page.keyboard.press(keys[i])
  }
}

test.beforeEach(async ({ page }) => {
  await page.clock.install()
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  // The installed clock still runs with real time; stop it, so only runFor() moves it
  await page.clock.pauseAt(Date.now() + 5000)
})

test('tapping the tempo button 4 times sets the tempo from the tap interval', async ({ page }) => {
  const button = tapButton(page)
  await expect(button).toHaveText('140')
  await expect(button).toHaveAttribute('title', 'Tap to set the tempo (T)')
  await expect(button).toHaveAttribute('aria-label', 'Tap tempo, 140 BPM')

  await paceClicks(button, 4, 400)

  await expect(button).toHaveText('150')
  await expect(button).toHaveAttribute('aria-label', 'Tap tempo, 150 BPM')
})

test('pressing T sets tap tempo outside text inputs and ignores typing in inputs', async ({ page }) => {
  const button = tapButton(page)
  await expect(button).toHaveText('140')

  await paceKeys(page, ['t', 'T', 't', 'T'], 500)

  await expect(button).toHaveText('120')

  // Typing "t" inside the search input must not trigger tap tempo
  const search = page.getByLabel('Search tunes')
  await search.focus()
  await paceKeys(page, ['t', 't', 't', 't'], 350)
  await expect(button).toHaveText('120')
})

test('tap tempo button fits without horizontal overflow at 1366, 1280 and 390 px', async ({ page }) => {
  const button = tapButton(page)
  for (const width of [1366, 1280, 390]) {
    await page.setViewportSize({ width, height: 844 })
    if (width === 390) await page.getByRole('button', { name: /^Tempo, / }).click() // on a phone it is in the sheet of the tune
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    await expect(button).toBeVisible()
    const box = await button.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1)
  }
})
