import { expect, test, type Page } from './fixtures'

const region = (page: Page) => page.getByRole('region', { name: 'Style lab' })
const openLab = async (page: Page) => {
  await page.getByRole('button', { name: 'Edit: Style lab' }).click()
  await expect(region(page)).toBeVisible()
  return region(page)
}
const stylePick = (page: Page) => page.locator('.play-panel').getByLabel('Style', { exact: true })
const chosen = (page: Page) => stylePick(page).locator('option:checked')
const saved = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('openstand:my-styles') ?? '[]') as { name: string }[]).map((s) => s.name))
const menu = async (page: Page, item: string) => {
  await region(page).locator('.lab-head').getByRole('button', { name: 'More' }).click()
  await region(page).locator('.lab-menu').getByRole('button', { name: item }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
})

test('the first change makes a style of your own, kept without asking', async ({ page }) => {
  await stylePick(page).selectOption('bossa-nova')
  const lab = await openLab(page)
  await expect(lab).toContainText('Bossa Nova stays as it is')
  expect(await saved(page)).toEqual([])
  await expect(stylePick(page)).toHaveValue('bossa-nova')

  await lab.getByRole('button', { name: 'Cross-stick, beat 1, step 2: off' }).click()
  await expect(lab.getByRole('button', { name: 'Cross-stick, beat 1, step 2: normal' })).toBeVisible()
  await expect(lab).toContainText('Saved in My styles')
  await expect(chosen(page)).toHaveText('My Bossa Nova')
  await lab.getByRole('button', { name: 'Done' }).click()
  await expect(lab).toBeHidden()

  // Still there after another tune and after a reload, and open to more changes
  await page.getByText('Bossa Workout', { exact: true }).click()
  await page.getByText('Jazz Blues', { exact: true }).click()
  await expect(chosen(page)).toHaveText('My Bossa Nova')
  await page.reload()
  await expect(chosen(page)).toHaveText('My Bossa Nova')
  await openLab(page)
  await expect(lab.getByRole('button', { name: 'Cross-stick, beat 1, step 2: normal' })).toBeVisible()
  await lab.getByRole('textbox', { name: 'Name' }).fill('Rainy bossa')
  await lab.getByRole('button', { name: 'Done' }).click()
  expect(await saved(page)).toEqual(['Rainy bossa'])
  await expect(chosen(page)).toHaveText('Rainy bossa')
})

test('looking changes nothing, and neither does closing in any way', async ({ page }) => {
  await openLab(page)
  await page.keyboard.press('Escape')
  await expect(region(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Edit: Style lab' })).toBeFocused()
  await openLab(page)
  await page.goBack()
  await expect(region(page)).toBeHidden()
  await openLab(page)
  await page.getByText('Bossa Workout', { exact: true }).click()
  await expect(region(page)).toBeHidden()
  await expect(stylePick(page)).toHaveValue('bossa-nova')
  expect(await saved(page)).toEqual([])
  expect(await page.evaluate(() => localStorage.getItem('openstand:tune-settings') ?? '{}')).not.toContain('style')
})

test('a second style from the same one stands beside the first', async ({ page }) => {
  for (const step of [2, 3]) {
    await stylePick(page).selectOption('medium-swing')
    const lab = await openLab(page)
    await lab.getByRole('button', { name: `Snare, beat 1, step ${step}: off` }).click()
    await lab.getByRole('button', { name: 'Done' }).click()
  }
  expect(await saved(page)).toEqual(['My Medium Swing', 'My Medium Swing 2'])
})

test('every change can be undone, all at once too', async ({ page }) => {
  const lab = await openLab(page)
  const undo = lab.getByRole('button', { name: 'Undo', exact: true })
  await expect(undo).toBeDisabled()
  await lab.getByRole('button', { name: 'Remove Ride' }).click({ force: true })
  await expect(lab.getByRole('rowheader', { name: 'Ride' })).toHaveCount(0)
  await page.keyboard.press('Control+z')
  await expect(lab.getByRole('rowheader', { name: 'Ride' })).toBeVisible()
  // Back where it began: nothing is kept
  expect(await saved(page)).toEqual([])
  await expect(stylePick(page)).toHaveValue('medium-swing')
  await page.keyboard.press('Control+Shift+z')
  await expect(lab.getByRole('rowheader', { name: 'Ride' })).toHaveCount(0)
  expect(await saved(page)).toEqual(['My Medium Swing'])

  await lab.getByRole('button', { name: 'Kick, beat 1, step 2: off' }).click()
  await menu(page, 'Undo all changes')
  await expect(lab.getByRole('rowheader', { name: 'Ride' })).toBeVisible()
  await expect(lab.getByRole('button', { name: 'Kick, beat 1, step 2: off' })).toBeVisible()
  // Typing a name is one step
  await lab.getByRole('textbox', { name: 'Name' }).pressSequentially(' x')
  await undo.click()
  await expect(lab.getByRole('textbox', { name: 'Name' })).toHaveValue('My Medium Swing')
})

test('another style chosen in the panel is the next one in the lab', async ({ page }) => {
  const lab = await openLab(page)
  await lab.getByRole('button', { name: 'Snare, beat 1, step 2: off' }).click()
  await stylePick(page).selectOption('bossa-nova')
  await expect(lab.getByRole('textbox', { name: 'Name' })).toHaveValue('My Bossa Nova')
  await expect(stylePick(page)).toHaveValue('bossa-nova')
  expect(await saved(page)).toEqual(['My Medium Swing'])
})

test('a copy leaves the style alone; deleting goes back to the tune’s own', async ({ page }) => {
  const lab = await openLab(page)
  await lab.getByRole('button', { name: 'Snare, beat 1, step 2: off' }).click()
  await menu(page, 'Duplicate')
  await expect(lab.getByRole('textbox', { name: 'Name' })).toHaveValue('My Medium Swing 2')
  expect(await saved(page)).toEqual(['My Medium Swing', 'My Medium Swing 2'])
  await menu(page, 'Delete')
  await expect(lab).toBeHidden()
  expect(await saved(page)).toEqual(['My Medium Swing'])
  await expect(stylePick(page)).toHaveValue('medium-swing')
})

test('a deleted style comes back, to the tunes that had it too', async ({ page }) => {
  const lab = await openLab(page)
  await lab.getByRole('button', { name: 'Snare, beat 1, step 2: off' }).click()
  await lab.getByRole('button', { name: 'Done' }).click()
  const id = await stylePick(page).inputValue()
  await page.getByText('Bossa Workout', { exact: true }).click()
  await stylePick(page).selectOption(id)
  await openLab(page)
  await menu(page, 'Delete')
  await expect(stylePick(page)).toHaveValue('bossa-nova')
  expect(await saved(page)).toEqual([])
  const undo = page.locator('.play-panel').getByRole('button', { name: 'Undo', exact: true })
  await expect(page.getByText('My Medium Swing is deleted.')).toBeVisible()

  // Also from another tune than the one it was deleted on
  await page.getByText('Jazz Blues', { exact: true }).click()
  await expect(stylePick(page)).toHaveValue('medium-swing')
  await undo.click()
  await expect(undo).toHaveCount(0)
  expect(await saved(page)).toEqual(['My Medium Swing'])
  await expect(chosen(page)).toHaveText('My Medium Swing')
  await page.getByText('Bossa Workout', { exact: true }).click()
  await expect(chosen(page)).toHaveText('My Medium Swing')
  await page.reload()
  await expect(chosen(page)).toHaveText('My Medium Swing')
})

test('the lab plays on while it is changed, one part alone too', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const lab = await openLab(page)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('.lab-now').first()).toBeAttached({ timeout: 30_000 })
  await lab.getByRole('button', { name: 'Snare, beat 1, step 2: off' }).click()
  await lab.getByRole('button', { name: 'Only this part' }).click()
  await lab.getByRole('tab', { name: 'Bass' }).click()
  await lab.getByRole('button', { name: 'My own line' }).click()
  await lab.getByRole('button', { name: '5th, beat 2, step 1: off' }).click()
  await lab.getByRole('tab', { name: 'Chords' }).click()
  await expect(page.locator('.lab-now').first()).toBeAttached()
  await lab.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeEnabled()
  expect(errors).toEqual([])
})

test('the keyboard goes about the grid with the arrows', async ({ page }) => {
  const lab = await openLab(page)
  await lab.getByRole('button', { name: 'Ride, beat 1, step 1: normal' }).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await expect(lab.getByRole('button', { name: 'Hi-hat foot, beat 1, step 2: off' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(lab.getByRole('button', { name: 'Hi-hat foot, beat 1, step 2: normal' })).toBeFocused()
  await lab.getByRole('tab', { name: 'Drums' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(lab.getByRole('tab', { name: 'Bass' })).toBeFocused()
})

test('a style from a link stands beside one of the same name', async ({ page, browser, baseURL, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const lab = await openLab(page)
  await lab.getByRole('button', { name: 'Snare, beat 1, step 2: off' }).click()
  await menu(page, 'Share link')
  await expect(lab.getByRole('button', { name: 'Link copied' })).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain('#style=')

  const other = await browser.newContext({ serviceWorkers: 'block' })
  const fresh = await other.newPage()
  await fresh.addInitScript(() => {
    localStorage.setItem('openstand:welcomed', 'yes')
    sessionStorage.setItem('openstand:place', 'tune')
  })
  await fresh.goto(baseURL!)
  const own = await openLab(fresh)
  await own.getByRole('button', { name: 'Kick, beat 1, step 2: off' }).click()
  await fresh.evaluate((hash) => (window.location.hash = hash), new URL(link).hash)
  await expect(own.getByRole('textbox', { name: 'Name' })).toHaveValue('My Medium Swing 2')
  await expect(own.getByRole('button', { name: 'Snare, beat 1, step 2: normal' })).toBeVisible()
  await expect(chosen(fresh)).toHaveText('My Medium Swing 2')
  expect(await saved(fresh)).toEqual(['My Medium Swing', 'My Medium Swing 2'])
  await other.close()

  // Opened first thing, in a browser that has never been here
  const first = await browser.newContext({ serviceWorkers: 'block' })
  const start = await first.newPage()
  await start.goto(link.replace(/^https?:\/\/[^/]+/, baseURL!))
  await expect(region(start).getByRole('textbox', { name: 'Name' })).toHaveValue('My Medium Swing')
  await region(start).getByRole('button', { name: 'Done' }).click()
  await expect(chosen(start)).toHaveText('My Medium Swing')
  await first.close()
})

test('a browser that cannot keep the style says so', async ({ page }) => {
  const lab = await openLab(page)
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await lab.getByRole('button', { name: 'Snare, beat 1, step 2: off' }).click()
  await expect(page.getByText('This browser could not keep the style')).toBeVisible()
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('two beats at a time under the finger, nothing off the side', async ({ page }) => {
    // The panel of the wide screen is not there: the way in is beside the style
    await page.getByRole('button', { name: 'Playback controls' }).tap()
    await page.getByRole('button', { name: 'Edit: Style lab' }).tap()
    const lab = region(page)
    await expect(lab).toBeVisible()
    for (const name of ['Undo', 'Done']) await expect(lab.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 })
    const hits = lab.locator('tbody tr').first().locator('.lab-hit')
    await expect(hits).toHaveCount(8)
    await expect(hits.last()).toBeInViewport({ ratio: 1 })
    expect((await hits.first().boundingBox())!.width).toBeGreaterThanOrEqual(28)
    await lab.getByRole('button', { name: '3–4' }).tap()
    await lab.getByRole('button', { name: 'Snare, beat 3, step 2: off' }).tap()
    await expect(lab.getByRole('button', { name: 'Snare, beat 3, step 2: normal' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    await lab.getByRole('button', { name: 'Done' }).tap()
    await expect(lab).toBeHidden()
  })
})
