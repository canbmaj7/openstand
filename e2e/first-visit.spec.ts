import { expect, openSettings } from './fixtures'
import { test } from '@playwright/test'

test.use({ storageState: { cookies: [], origins: [] }, locale: 'tr-TR' })

test('a first visit asks once what the player plays, and speaks the language of the browser', async ({ page }) => {
  await page.goto('/')
  const welcome = page.locator('.welcome-dialog')
  await expect(welcome.getByRole('button', { name: 'Türkçe' })).toHaveAttribute('aria-pressed', 'true')
  await welcome.getByRole('button', { name: 'English' }).click()
  await welcome.getByRole('button', { name: 'Stage' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'stage')
  await welcome.getByRole('button', { name: 'Tenor sax' }).click()
  await welcome.getByRole('button', { name: 'Bass only' }).click()
  await welcome.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(welcome).toHaveCount(0)

  // Kept, not asked again, and changed in the settings
  await page.reload()
  await expect(page.locator('.start-page')).toBeVisible()
  await expect(welcome).toHaveCount(0)
  const settings = await openSettings(page, 'Playback')
  await expect(settings.getByLabel('I play')).toHaveValue('tenor')
  await expect(settings.getByLabel('Reads in')).toHaveValue('Bb')
  await expect(settings.getByLabel('Playing with me')).toHaveValue('bass')
  await settings.getByLabel('Playing with me').selectOption('rhythm')
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('openstand:muted') ?? '{}'))).toMatchObject({ bass: false, comp: true, drums: false })
})

test('the questions can be closed, and a shared chart opens without them', async ({ page }) => {
  await page.goto('/#tune=abc')
  await expect(page.locator('.library, .sheet').first()).toBeVisible()
  await expect(page.locator('.welcome-dialog')).toHaveCount(0)
  await page.evaluate(() => sessionStorage.clear())
  await page.goto('/?again')
  await expect(page.locator('.welcome-dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.welcome-dialog')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.start-page')).toBeVisible()
  await expect(page.locator('.welcome-dialog')).toHaveCount(0)
})

test('the history opens from the start page, and a tune from the history', async ({ page }) => {
  await page.addInitScript(() => {
    const day = (ago: number) => {
      const d = new Date(Date.now() - ago * 86_400_000)
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }
    localStorage.setItem('openstand:lang', 'en')
    localStorage.setItem('openstand:practice-log', JSON.stringify({ 'lib-1sso6bt9i530z': { last: Date.now(), bpm: 132, keys: [7], seconds: 600, choruses: 9, days: { [day(0)]: { seconds: 600, choruses: 9 } } } }))
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'History', exact: true }).click()
  const history = page.getByRole('dialog', { name: 'Practice history' })
  await expect(history.locator('.practice-days li')).toHaveCount(7)
  await expect(history.locator('.practice-days li').last()).toHaveAttribute('aria-label', /: 10 min/)
  await history.locator('.tune').first().click()
  await expect(history).toHaveCount(0)
  await expect(page.locator('.sheet-title')).toHaveText('Autumn Leaves')
})
