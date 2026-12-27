import { expect, test, type Page } from './fixtures'

async function drag(page: Page, selector: string, dx: number, dy: number) {
  const box = (await page.locator(selector).boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + Math.min(box.height / 2, 200)]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 5 })
  await page.mouse.up()
}

test('the tune list is made wider by its edge, and stays so', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  const width = async () => Math.round((await page.locator('.library').boundingBox())!.width)
  const usual = await width()
  await drag(page, '.side-edge-left', 80, 0)
  expect(await width()).toBe(usual + 80)
  await page.reload()
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  expect(await width()).toBe(usual + 80)

  // By keyboard, without transposing the tune
  const meta = await page.locator('.sheet-meta-right').first().textContent()
  await page.locator('.side-edge-left').focus()
  await page.keyboard.press('ArrowLeft')
  expect(await width()).toBe(usual + 64)
  expect(await page.locator('.sheet-meta-right').first().textContent()).toBe(meta)
  await page.locator('.side-edge-left').dblclick({ position: { x: 4, y: 100 } })
  expect(await width()).toBe(usual)
})

test('the chords window grows from its corner, and stays so', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await page.getByRole('button', { name: /^Chords/ }).first().click()
  const size = async () => (await page.locator('#chords .chords-panel').boundingBox())!
  const before = await size()
  await drag(page, '.chords-window-corner', -120, -100)
  const after = await size()
  expect(Math.round(after.width - before.width)).toBe(120)
  expect(after.height).toBeGreaterThan(before.height + 60)
  expect(Math.round(after.x + after.width)).toBe(Math.round(before.x + before.width))
  await page.reload()
  await page.getByRole('button', { name: /^Chords/ }).first().click()
  expect(Math.round((await size()).width)).toBe(Math.round(after.width))
})

test('a computer is not offered the share sheet', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await page.getByRole('button', { name: 'Share', exact: true }).first().click()
  await expect(page.locator('.share-option').first()).toBeVisible()
  await expect(page.getByText('Send…')).toHaveCount(0)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  test('a chart is sent through the share sheet', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'isMobile')
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: async (data: ShareData) => void Object.assign(window, { sent: data }) })
    })
    await page.goto('/')
    await expect(page.locator('.sheet .bar').first()).toBeVisible()
    await page.getByRole('button', { name: 'Edit, share, view' }).click()
    await page.locator('.phone-menu-item', { hasText: 'Share' }).click()
    await page.getByRole('button', { name: /^Send…/ }).click()
    await expect.poll(() => page.evaluate(() => (window as unknown as { sent?: ShareData }).sent?.url ?? '')).toContain('#tune=')
  })
})
