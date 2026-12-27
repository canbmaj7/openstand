import { expect, test } from '@playwright/test'

// As on a first visit, with the library, and without the tests' usual start on the stand
test.use({ storageState: { cookies: [], origins: [] } })

test('a visit begins on the start page, and the list comes all at once', async ({ page }) => {
  let give = () => {}
  const asked = new Promise<void>((resolve) => (give = resolve))
  await page.route('**/library/tunes.txt', async (route) => {
    await asked
    await route.continue()
  })
  await page.goto('/')
  const start = page.getByRole('region', { name: 'Start' })
  await expect(start.getByRole('heading', { name: 'OpenStand' })).toBeVisible()
  await expect(page.locator('.status-count')).toHaveText('Loading tunes…')
  await expect(page.locator('.library-list .tune')).toHaveCount(0)
  await expect(page.locator('.play-panel')).toHaveCount(0)

  give()
  await expect(page.locator('.status-count')).toHaveText(/^5,4\d\d tunes$/)
  await expect(page.locator('.library-list .tune')).toHaveCount(250)
  await expect(start.locator('.start-title')).toHaveText(['Autumn Leaves', 'Blue Bossa', 'Blue Monk', "Now's The Time"])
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
