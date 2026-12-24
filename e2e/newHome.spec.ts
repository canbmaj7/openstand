import type { BrowserContext, Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { NEW_HOME } from './storage'

const OLD_HOME = 'https://openstand-eta.vercel.app'

// The test build answers at both addresses, so the browser keeps their data apart as it would for real
async function serveBothHomes(context: BrowserContext) {
  for (const home of [OLD_HOME, NEW_HOME]) {
    await context.route(`${home}/**`, async (route) => {
      const { pathname, search } = new URL(route.request().url())
      if (pathname === '/library/tunes.txt') return route.fulfill({ body: '' })
      if (pathname.startsWith('/_vercel/')) return route.fulfill({ body: '', contentType: 'text/javascript' })
      await route.fulfill({ response: await route.fetch({ url: `http://localhost:4173${pathname}${search}` }) })
    })
  }
}

// Puts a setting in place without starting the app
async function keepSettings(page: Page, home: string, settings: Record<string, string>) {
  await page.goto(`${home}/favicon.svg`)
  await page.evaluate((all) => Object.entries(all).forEach(([k, v]) => localStorage.setItem(k, v)), settings)
}

// Reads or writes the app's own database, with the app open
const takes = (page: Page, add?: string) =>
  page.evaluate(async (text) => {
    const open = indexedDB.open('openstand')
    const db = await new Promise<IDBDatabase>((resolve) => (open.onsuccess = () => resolve(open.result)))
    const store = db.transaction('takes', 'readwrite').objectStore('takes')
    if (text) store.put({ id: 'take-1', tuneId: 'x', title: 'Take', createdAt: 1, seconds: 1, bpm: 120, blob: new Blob([text], { type: 'audio/webm' }) })
    const all = store.getAll()
    const rows = await new Promise<{ id: string; blob: Blob }[]>((resolve) => (all.onsuccess = () => resolve(all.result)))
    db.close()
    return Promise.all(rows.map(async (r) => [r.id, r.blob.type, await r.blob.text()]))
  }, add)

// Files still on their way when a test ends are no failure
test.afterEach(({ context }) => context.unrouteAll({ behavior: 'ignoreErrors' }))

test('a visitor with nothing saved goes from the old address to the new one, shared chart and all', async ({ page, context }) => {
  await serveBothHomes(context)
  await page.goto(`${OLD_HOME}/#tune=abc`)
  await page.waitForURL((url) => url.origin === NEW_HOME)
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
})

test('one click takes tunes, recordings and settings to the new address, and keeps what is there', async ({ page, context }) => {
  await serveBothHomes(context)
  await keepSettings(page, NEW_HOME, { 'openstand:tuning': '442', 'openstand:tune-notes': '{"b":"new"}' })
  await keepSettings(page, OLD_HOME, { 'openstand:tuning': '438', 'openstand:left-handed': '1', 'openstand:tune-notes': '{"a":"old"}' })

  await page.goto(`${OLD_HOME}/`)
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('textbox', { name: 'Title' }).fill('Moving Waltz')
  await page.getByRole('button', { name: 'Write the chords' }).click()
  await page.getByRole('button', { name: 'Save to My tunes' }).click()
  await expect(page.locator('[aria-label="Moving Waltz chord chart"]')).toBeVisible()
  await takes(page, 'sound')

  const [arrival] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Move everything' }).click()])
  await expect(page.getByText('Everything is at new-home.test now')).toBeVisible()
  await arrival.waitForURL(`${NEW_HOME}/`)
  await expect(arrival.locator('.library-list .tune-title', { hasText: 'Moving Waltz' })).toHaveCount(1)
  expect(await takes(arrival)).toEqual([['take-1', 'audio/webm', 'sound']])
  const settings = await arrival.evaluate(() => ({ ...localStorage }))
  expect(settings['openstand:tuning']).toBe('442')
  expect(settings['openstand:left-handed']).toBe('1')
  expect(JSON.parse(settings['openstand:tune-notes'])).toEqual({ a: 'old', b: 'new' })

  // From now on the old address leads to the new one
  await page.goto(`${OLD_HOME}/?again`)
  await page.waitForURL((url) => url.origin === NEW_HOME)
})

test('if the new address does not answer, everything stays and the old one still works', async ({ page, context }) => {
  await serveBothHomes(context)
  await keepSettings(page, OLD_HOME, { 'openstand:tuning': '438' })
  await context.route(`${NEW_HOME}/**`, (route) => route.abort())
  await page.goto(`${OLD_HOME}/`)
  const [tab] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Move everything' }).click()])
  await tab.close()
  await expect(page.getByText('everything is still here')).toBeVisible()
  await page.reload()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  expect(new URL(page.url()).origin).toBe(OLD_HOME)
})
