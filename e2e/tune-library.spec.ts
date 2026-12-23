import { expect, test } from '@playwright/test'

// As on a first visit, without the tests' own tunes
test.use({ storageState: { cookies: [], origins: [] } })

test('a first visit opens on Autumn Leaves, with no example tunes and no Turkish playlist', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet-title')).toHaveText('Autumn Leaves')
  await expect(page.locator('.menu-item', { hasText: 'Modern jazz' })).toBeVisible()
  await expect(page.locator('.menu-item', { hasText: /Examples|Türkçe/ })).toHaveCount(0)
})

test('the library comes with the app: find a standard, play it, and it is still open after a reload', async ({ page }) => {
  await page.goto('/')
  const search = page.getByRole('searchbox', { name: 'Search tunes' })
  await search.fill('autumn leaves')
  await page.locator('.library-list .tune', { hasText: 'Autumn Leaves' }).first().click()
  await expect(page.locator('.sheet-title')).toHaveText('Autumn Leaves')
  const play = page.getByRole('button', { name: 'Play', exact: true })
  await expect(play).toBeEnabled({ timeout: 20_000 })
  await play.click()
  await expect(page.locator('.bar-highlight')).toBeVisible({ timeout: 15_000 })

  // Without the library (a slow line), the app still opens on the same tune
  await page.route('**/library/tunes.txt', (route) => route.abort())
  await page.reload()
  await expect(page.locator('.sheet-title')).toHaveText('Autumn Leaves')
})

test('a long playlist shows more on request, and built-in playlists cannot be removed', async ({ page }) => {
  await page.goto('/')
  await page.locator('.menu-item', { hasText: 'Jazz standards' }).click()
  const tunes = page.locator('.library-list .tune')
  await expect(tunes).toHaveCount(250)
  await page.getByRole('button', { name: /Show more/ }).click()
  await expect(tunes).toHaveCount(500)
  await expect(page.getByRole('button', { name: 'Remove', exact: true })).toHaveCount(0)
})

test('the library has a list for jam sessions', async ({ page }) => {
  await page.goto('/')
  await page.locator('.menu-item', { hasText: 'Jam session tunes' }).click()
  await expect(page.locator('.library-count').first()).toHaveText(/^1[34]\d$/, { timeout: 15_000 })
  await expect(page.locator('.tune-title', { hasText: 'Stella By Starlight' })).toBeVisible()
})
