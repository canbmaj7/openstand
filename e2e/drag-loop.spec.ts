import { expect, test } from './fixtures'

const middle = async (locator: import('@playwright/test').Locator) => {
  const box = (await locator.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-measure="6"]')).toBeVisible()
})

test('dragging across bars loops them; a click still opens the chord', async ({ page }) => {
  const from = await middle(page.locator('[data-measure="1"]'))
  const to = await middle(page.locator('[data-measure="6"]'))
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 8 })
  await expect(page.locator('.bar-in-range')).toHaveCount(6)
  await page.mouse.up()
  await expect(page.locator('.bar-in-range')).toHaveCount(6)
  await expect(page.getByText('Bars 2–7').first()).toBeVisible()

  await page.locator('[data-measure="0"] .chord').first().click()
  await expect(page.getByLabel('Chord helper').first()).toBeVisible()
  await expect(page.locator('.bar-in-range')).toHaveCount(6)
})

test('on a touchscreen, hold then drag loops; a quick swipe does not', async ({ page }) => {
  const from = await middle(page.locator('[data-measure="1"]'))
  const to = await middle(page.locator('[data-measure="2"]'))
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] })

  await touch('touchStart', from)
  await touch('touchMove', to)
  await touch('touchEnd')
  await expect(page.locator('.bar-in-range')).toHaveCount(0)

  await touch('touchStart', from)
  await expect(page.locator('.bar-in-range')).toHaveCount(1)
  await touch('touchMove', to)
  await expect(page.locator('.bar-in-range')).toHaveCount(2)
  await touch('touchEnd')
  await expect(page.locator('.bar-in-range')).toHaveCount(2)
})

test('R marks a loop while the band plays: start, end, off', async ({ page }) => {
  const play = page.getByRole('button', { name: 'Play', exact: true })
  await expect(play).toBeEnabled({ timeout: 20_000 })
  await play.click()
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await expect(page.locator('[data-measure="1"] .bar-highlight')).toBeVisible({ timeout: 15_000 })
  await page.keyboard.press('r')
  await expect(page.locator('.bar-in-range').first()).toBeVisible()
  await expect(page.locator('[data-measure="2"] .bar-highlight')).toBeVisible({ timeout: 10_000 })
  await page.keyboard.press('r')
  await expect(page.locator('.play-panel').getByLabel('Loop').locator('option:checked')).toHaveText('Bars 2–3')
  await expect(page.locator('.bar-in-range')).toHaveCount(2)
  await page.keyboard.press('r')
  await expect(page.locator('.bar-in-range')).toHaveCount(0)
})
