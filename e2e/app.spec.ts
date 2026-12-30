import { expect, test, type Page, writeBarByBar } from './fixtures'

// The main things a visitor does, in a clean browser with nothing saved.

const labButton = (page: Page) => page.getByRole('button', { name: /^(edit: )?style lab$/i })
const chords = (page: Page) => page.locator('.chord:not(.chord-nc)')
// A transport control by its visible label (the label element also holds the options' text)
const control = (page: Page, label: string) =>
  page.locator('label.control', { has: page.locator('.label', { hasText: new RegExp(`^${label}$`) }) }).locator('select')
const barNumber = async (page: Page) => Number((await page.locator('.readout').textContent())?.match(/Bar\s(\d+)/)?.[1] ?? 0)

async function play(page: Page) {
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
}

async function stop(page: Page) {
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /chord chart$/ }).or(page.locator('[aria-label$="chord chart"]')).first()).toBeVisible()
})

test('a tune plays and the bar counter moves', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await play(page)
  await expect(page.locator('.readout')).toContainText(/Bar\s\d+/)
  const first = await barNumber(page)
  await expect.poll(() => barNumber(page), { timeout: 20_000 }).toBeGreaterThan(first)
  await stop(page)
  expect(errors).toEqual([])
})

test('Space toggles playback after a pointer click but keeps keyboard button activation', async ({ page }) => {
  const shareButton = page.getByRole('button', { name: 'Share' })

  await shareButton.focus()
  await shareButton.press('Space')
  await expect(shareButton).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await shareButton.press('Space')
  await expect(shareButton).toHaveAttribute('aria-expanded', 'false')

  await shareButton.click()
  await expect(shareButton).toHaveAttribute('aria-expanded', 'true')
  await shareButton.press('Space')
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  await expect(shareButton).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

test('changing the key re-spells the chords', async ({ page }) => {
  const before = await chords(page).first().locator('.sr-only').textContent()
  const key = control(page, 'Key')
  const current = await key.inputValue()
  await key.selectOption(String((Number(current) + 2) % 12))
  await expect(chords(page).first()).not.toHaveAccessibleName(before!)
})

test('clicking the selected chord again closes the chord helper', async ({ page }) => {
  const helper = page.getByLabel('Chord helper')
  const first = chords(page).first()
  const sameSymbolElsewhere = chords(page).filter({ has: page.locator('.sr-only', { hasText: /^F7(, start point)?$/ }) }).nth(1)
  const another = chords(page).nth(1)

  await first.click()
  await expect(helper).toBeVisible()
  await expect(helper.getByRole('heading')).toHaveText('F7')

  // The chart position, not just the chord symbol, identifies the selection.
  await sameSymbolElsewhere.click()
  await expect(helper).toBeVisible()
  await sameSymbolElsewhere.click()
  await expect(helper).not.toBeVisible()

  await another.click()
  await expect(helper).toBeVisible()
  await expect(helper.getByRole('heading')).toHaveText('Bb7')

  await another.press('Enter')
  await expect(helper).not.toBeVisible()
  await another.press('Enter')
  await expect(helper).toBeVisible()
})

test('a tune can be found in the library', async ({ page }) => {
  const search = page.getByPlaceholder('Title, style, lyrics or ii V I')
  await search.fill('bossa')
  await expect(page.getByText('Afro 6/8 Minor', { exact: true })).toBeVisible()
  await page.getByText('Bossa Workout', { exact: true }).click()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Bossa Workout/)
})

test('a tune link opens the same chart in another browser', async ({ page, browser, baseURL }) => {
  const title = await page.locator('[aria-label$="chord chart"]').first().getAttribute('aria-label')
  await page.getByRole('button', { name: 'Share' }).click()
  await page.getByRole('button', { name: /Copy OpenStand link/ }).click()
  await expect(page.getByText('Link copied')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain('#tune=')

  const other = await browser.newContext({ serviceWorkers: 'block' })
  const fresh = await other.newPage()
  await fresh.goto(link.replace(/^https?:\/\/[^/]+/, baseURL!))
  await expect(fresh.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', title!)
  await other.close()
})

test('on a phone nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(await sideways()).toBeLessThanOrEqual(0)
  await page.getByRole('button', { name: 'Edit, share, view' }).click()
  await labButton(page).click()
  await expect(page.getByRole('region', { name: 'Style lab' })).toBeVisible()
  expect(await sideways()).toBeLessThanOrEqual(0)
  await play(page)
  await stop(page)
})

test('the mixer has a master volume that is kept, and a level meter that moves', async ({ page }) => {
  await play(page)
  const master = page.getByRole('slider', { name: 'Master volume' })
  await expect(master).toHaveValue('100')
  // The meter's level bar rises while the band plays
  const bar = page.locator('.meter-bar')
  await expect.poll(() => bar.evaluate((e) => 100 - (parseFloat(e.style.transform.slice('translateY('.length)) || 100)), { timeout: 15_000 }).toBeGreaterThan(20)
  await master.fill('80')
  await stop(page)
  await page.reload()
  await expect(page.getByRole('slider', { name: 'Master volume' })).toHaveValue('80')
})

test('copies of the app and local builds send no error reports', async ({ page }) => {
  const reports: string[] = []
  page.on('request', (r) => {
    if (/sentry|ingest/.test(r.url())) reports.push(r.url())
  })
  await page.evaluate(() => setTimeout(() => {
    throw new Error('test error')
  }))
  await page.waitForTimeout(500)
  expect(reports).toEqual([])
})

test('chords iReal Pro lacks can be typed, are drawn and play', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await writeBarByBar(page)
  const typed = ['C5', 'Csus2', 'Cdim(maj7)', 'C+maj7', 'Cmaj7sus4', 'Cadd11']
  for (const [i, symbol] of typed.entries()) {
    const input = page.getByLabel(`Chords in bar ${i + 1}`)
    await input.fill(symbol)
    await expect(input).toHaveAttribute('aria-invalid', 'false')
    await input.press('Enter')
  }
  for (const [i, label] of ['C5', 'Csus2', 'Comaj7', 'C+maj7', 'Cmaj7sus', 'Cadd11'].entries()) {
    const chord = page.locator(`[data-measure="${i}"] .chord`).first()
    await expect(chord).toBeVisible()
    await expect(chord.locator('.sr-only')).toHaveText(label)
  }
  await page.getByRole('button', { name: /^Save/ }).click()
  await expect(page.getByRole('button', { name: 'Comaj7' }).first()).toBeVisible()
  await play(page)
  await page.waitForTimeout(1500)
  await stop(page)
  expect(errors).toEqual([])
})
