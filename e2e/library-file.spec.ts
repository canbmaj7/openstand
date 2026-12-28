import { expect, testWithLibrary as test, writeBarByBar } from './fixtures'
import type { Page } from '@playwright/test'

const all = (page: Page) => expect(page.locator('.library-menu .menu-count').first()).toHaveText(/^5,\d{3}$/, { timeout: 30_000 })

/** How often the file was asked for over the network. */
function countDownloads(page: Page) {
  const count = { now: 0 }
  page.on('request', (r) => {
    if (r.url().includes('/library/tunes.txt')) count.now += 1
  })
  return count
}

test('the library is downloaded once, and again only when the copy here is damaged', async ({ page }) => {
  const downloads = countDownloads(page)
  await page.goto('/')
  await all(page)
  expect(downloads.now).toBe(1)
  await page.reload()
  await all(page)
  expect(downloads.now).toBe(1)

  await page.evaluate(async () => {
    const cache = await caches.open('library')
    const [kept] = await cache.keys()
    const text = await (await cache.match(kept))!.text()
    await cache.put(kept, new Response(text.slice(0, text.length / 2)))
  })
  await page.reload()
  await all(page)
  expect(downloads.now).toBe(2)
  await page.reload()
  await all(page)
  expect(downloads.now).toBe(2)
})

test('offline after an update, the library from before is still there', async ({ page }) => {
  await page.goto('/')
  await all(page)
  await page.evaluate(async () => {
    const cache = await caches.open('library')
    const [kept] = await cache.keys()
    await cache.put('/library/tunes.txt?v=older', (await cache.match(kept))!)
    await cache.delete(kept)
  })
  await page.route('**/library/tunes.txt*', (route) => route.abort())
  await page.reload()
  await all(page)
})

test('a tune of the library has no delete, and a change to it is a tune of my own', async ({ page }) => {
  await page.goto('/')
  await all(page)
  await page.locator('.list-search input').fill('Solar')
  const rows = page.locator('.library-list .tune')
  await rows.filter({ hasText: /^Solar/ }).first().click()
  await rows.filter({ hasText: /^Solar/ }).first().click({ button: 'right' })
  await expect(page.getByRole('menu').or(page.locator('.tune-menu')).first()).toBeVisible()
  await expect(page.locator('.tune-menu-delete')).toHaveCount(0)
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await writeBarByBar(page)
  await expect(page.getByRole('button', { name: /Delete tune/ })).toHaveCount(0)
  await page.getByLabel(/^Chords in bar 1/).fill('C-6')
  await page.getByRole('button', { name: 'Save to My tunes' }).click()
  await expect(page.locator('.sheet .chord').first()).toContainText('6')
  await page.reload()
  await all(page)
  await expect(rows.filter({ hasText: /^Solar/ })).toHaveCount(0) // the search is empty again
  await page.locator('.list-search input').fill('Solar')
  await expect.poll(() => rows.filter({ hasText: /^Solar/ }).count()).toBeGreaterThan(1) // the library's own and mine
})
