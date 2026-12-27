import { expect, test } from './fixtures'

test('a tune is closed with its button or with Escape, which first closes what is open over it', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet-title')).toBeVisible()
  await page.getByRole('button', { name: 'Close tune' }).click()
  await expect(page.locator('.start-page')).toBeVisible()

  await page.locator('.start-open').first().click()
  await expect(page.locator('.start-page')).toHaveCount(0)
  await page.getByRole('button', { name: 'Share' }).click()
  await expect(page.locator('.popover-panel')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.popover-panel')).toHaveCount(0)
  await expect(page.locator('.start-page')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('.start-page')).toBeVisible()
})

test('settings close on a click beside the window, not on its own margin', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  const dialog = page.getByRole('dialog', { name: 'Settings' })
  const box = (await dialog.boundingBox())!
  await page.mouse.click(box.x + 8, box.y + 200)
  await page.mouse.click(box.x + 200, box.y + 6)
  await expect(dialog).toBeVisible()
  await page.mouse.click(box.x - 30, box.y + 200)
  await expect(dialog).toHaveCount(0)
})

test('the changelog opens in the app, with the older days', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: "What's new" }).click()
  const news = page.getByRole('dialog', { name: "What's new" })
  await expect(news.getByRole('heading', { name: 'November 1, 2026 OpenStand 0.1.0' })).toBeAttached()
  await expect(news.getByRole('link', { name: 'The same list on GitHub' })).toBeAttached()
  await page.keyboard.press('Escape')
  await expect(news).toHaveCount(0)
})

test('writing to us begins an issue that tells the browser and the tune', async ({ page }) => {
  await page.goto('/')
  const link = new URL((await page.getByRole('link', { name: 'Write to us' }).getAttribute('href'))!)
  expect(link.pathname).toBe('/canbmaj7/openstand/issues/new')
  expect(link.searchParams.get('body')).toMatch(/What I was trying to do:[^]*Chrome \d+[^]*Tune: Jazz Blues/)
})

test('a tenor player with only a bass reads in Bb and hears a bass', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Close tune' }).click()
  await page.getByRole('button', { name: 'My instrument' }).click()
  const dialog = page.locator('.instrument-dialog')
  await dialog.getByRole('button', { name: 'Tenor sax' }).click()
  await dialog.getByRole('button', { name: 'Bass only' }).click()
  await dialog.getByRole('button', { name: 'Use this' }).click()
  await expect(dialog).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('openstand:instrument'))).toBe('Bb')
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('openstand:muted') ?? '{}'))).toMatchObject({ bass: false, comp: true, drums: true, click: true })

  // It is told again when the window is opened again
  await page.locator('.start-actions button').first().click()
  await expect(dialog.getByRole('button', { name: 'Bass only' })).toHaveAttribute('aria-pressed', 'true')
})

test('chords are looked for in all tunes from the search field', async ({ page }) => {
  await page.goto('/')
  await page.locator('.list-search').getByRole('button', { name: 'Find by chords' }).click()
  const dialog = page.getByRole('dialog', { name: 'Find by chords' })
  await expect(dialog.getByRole('button', { name: 'Show the tunes' })).toBeDisabled()
  await dialog.getByRole('button', { name: 'ii V I', exact: true }).click()
  await expect(dialog.getByRole('status')).toHaveText(/tunes have it$/)
  await dialog.getByRole('button', { name: 'Show the tunes' }).click()
  await expect(page.locator('.list-search input')).toHaveValue('ii V I')
  await expect(page.locator('.library-list .tune').first()).toBeVisible()
})

test('the list is sorted from its heading, and turned round', async ({ page }) => {
  await page.goto('/')
  const sort = page.locator('.library-head').getByLabel('Sort')
  await sort.selectOption('tempo')
  await expect(page.locator('.library-columns button[aria-pressed="true"]')).toContainText('Tempo')
  const first = await page.locator('.library-list .tune').first().innerText()
  await sort.selectOption({ label: 'Last to first' })
  await expect(page.locator('.library-list .tune').first()).not.toHaveText(first)
})

test('the band panel is made wider by its edge and stays so, and every tool above the chart stays in view', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.goto('/')
  const panel = page.locator('.play-panel')
  const edge = page.getByRole('separator', { name: 'Width of the band panel' })
  await edge.focus()
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft')
  await expect.poll(async () => (await panel.boundingBox())!.width).toBe(380)
  const fits = () => page.locator('.topbar').evaluate((bar) => bar.lastElementChild!.getBoundingClientRect().right <= bar.getBoundingClientRect().right)
  expect(await fits()).toBe(true)
  await page.reload()
  await expect.poll(async () => (await panel.boundingBox())!.width).toBe(380)
  await edge.dblclick({ position: { x: 4, y: 100 } })
  await expect.poll(async () => (await panel.boundingBox())!.width).toBe(300)
  await page.setViewportSize({ width: 1100, height: 800 })
  await expect.poll(fits).toBe(true)
})
