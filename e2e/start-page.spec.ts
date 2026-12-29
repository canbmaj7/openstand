import { expect, test } from '@playwright/test'
import { openSettings } from './fixtures'

// As on a first visit, with the library, and without the tests' usual start on the stand
test.use({ storageState: { cookies: [], origins: [] } })
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('openstand:welcomed', 'yes'))) // e2e/first-visit.spec.ts is about that

test('a visit begins on the start page, and the list comes all at once', async ({ page }) => {
  let give = () => {}
  const asked = new Promise<void>((resolve) => (give = resolve))
  await page.route('**/library/tunes.txt*', async (route) => {
    await asked
    await route.continue()
  })
  await page.goto('/')
  const start = page.getByRole('region', { name: 'Start' })
  await expect(start.getByRole('heading', { name: 'OpenStand' })).toBeVisible()
  await expect(page.locator('.library-more')).toHaveText('Loading tunes…')
  await expect(page.locator('.library-list .tune')).toHaveCount(0)
  await expect(page.locator('.play-panel')).toHaveCount(0)
  const first = ['Autumn Leaves', 'Blue Bossa', 'Blue Monk', "Now's The Time"]
  await expect(start.locator('.start-title')).toHaveText(first) // these don't wait for the list

  give()
  await expect(page.locator('.library-menu .menu-count').first()).toHaveText(/^5,2\d\d$/)
  await expect(page.locator('.library-list .tune')).toHaveCount(250)
  await expect(start.locator('.start-title')).toHaveText(first)
})

test('what was played last can be played again before the library is in', async ({ page }) => {
  await page.goto('/')
  await page.locator('.list-search input').fill('Solar')
  await page.locator('.library-list .tune').first().click()
  const title = await page.locator('.sheet-title').innerText()
  // As if it had been played for a minute
  await page.evaluate(() => {
    const id = localStorage.getItem('openstand:last-tune')!
    localStorage.setItem('openstand:practice-log', JSON.stringify({ [id]: { last: Date.now(), bpm: 120, keys: [0], seconds: 60, choruses: 1, days: {} } }))
    sessionStorage.clear()
  })
  await page.reload()
  await expect(page.locator('.start-title')).toHaveText([title])

  await page.route('**/library/tunes.txt*', () => {}) // never answers
  await page.reload()
  await expect(page.locator('.start-title')).toHaveText([title])
  await page.locator('.start-open').click()
  await expect(page.locator('.sheet-title')).toHaveText(title)
})

test('a tune opened from the start page stays after a reload, and the name in the menu leads back', async ({ page }) => {
  await page.goto('/')
  await page.locator('.start-open', { hasText: 'Blue Bossa' }).click()
  await expect(page.locator('.sheet-title')).toHaveText('Blue Bossa')
  await expect(page.locator('.sheet-title')).toBeVisible()
  await page.reload()
  await expect(page.locator('.sheet-title')).toHaveText('Blue Bossa')
  await expect(page.locator('.sheet-title')).toBeVisible()

  await page.getByRole('link', { name: 'OpenStand home' }).click()
  await expect(page.locator('.start-page')).toBeVisible()
  await expect(page.locator('.sheet-title')).toBeHidden()
})

test('the play button of a tune opens it and starts the band', async ({ page }) => {
  await page.goto('/')
  const play = page.getByRole('button', { name: 'Play Blue Bossa' })
  await expect(play).toBeEnabled({ timeout: 20_000 })
  await play.click()
  await expect(page.locator('.sheet-title')).toHaveText('Blue Bossa')
  await expect(page.locator('.bar-highlight')).toBeVisible({ timeout: 15_000 })
})

test('the list can be put away to make room for the chart, and a search brings it back', async ({ page }) => {
  await page.goto('/')
  await page.locator('.start-open', { hasText: 'Blue Bossa' }).click()
  await page.getByRole('button', { name: 'Tune list' }).click()
  await expect(page.locator('.library-list')).toBeHidden()
  await expect(page.locator('.library-menu')).toBeVisible()
  await page.keyboard.press('/')
  await expect(page.locator('.list-search input')).toBeFocused()
})

test('a narrow list has the title and the key, and the column it is sorted by', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 800 })
  await page.goto('/')
  const heads = page.locator('.library-columns button:visible')
  await expect(heads).toHaveText([/^Title/, 'Key'])
  await expect(page.locator('.library-list .tune-meta:visible')).toHaveCount(0)
  await page.evaluate(() => localStorage.setItem('openstand:tune-sort', 'composer'))
  await page.reload()
  await expect(heads).toHaveText([/^Title/, /^Composer/, 'Key'])
})

test('the version is at the foot of the page and in the settings; the tunes are counted beside All tunes', async ({ page }) => {
  await page.goto('/')
  const count = page.locator('.library-menu .menu-count').first()
  await expect(count).toHaveText(/^5,2\d\d$/, { timeout: 20_000 })
  const total = await count.textContent()
  await page.getByRole('button', { name: 'Library menu' }).first().click()
  await expect(page.locator('.library-head .library-count')).toHaveText(total!) // with the menu closed too

  await expect(page.locator('.status-version')).toHaveText(/^Version \d+\.\d+\.\d+$/)
  const settings = await openSettings(page, 'About')
  await expect(settings.getByText(/^Version \d+\.\d+\.\d+$/)).toBeVisible()
  await expect(settings.getByText(/^Released on \w+ \d+, \d{4}$/)).toBeVisible()
  await settings.getByRole('button', { name: "What's new" }).click()
  await expect(page.getByRole('dialog', { name: "What's new" })).toBeVisible()
})
