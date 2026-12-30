import { LANGUAGES } from '../src/i18n'
import { expect, openSettings, test } from './fixtures'

// A Turkish browser still opens in English; the language menu in the settings switches it
test.use({ locale: 'tr-TR' })

test('opens in English and switches language in the settings, remembered across reloads', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

  await openSettings(page, 'Library and language')
  const menu = page.getByRole('dialog').getByRole('combobox', { name: 'Language' })
  await expect(menu).toHaveValue('en')
  await expect(menu.locator('option')).toHaveCount(LANGUAGES.length)
  await expect(menu.locator('optgroup[label="By people"] option')).toHaveText(['English', 'Português (Brasil)', 'Türkçe'])
  await expect(menu.locator('optgroup[label="Machine translation"] option')).toHaveCount(LANGUAGES.length - 3)
  await expect(page.getByRole('link', { name: 'Suggest a better wording' })).toHaveAttribute('href', /issues\/new\?title=Translation%3A\+English/)
  await menu.selectOption('tr')
  await page.keyboard.press('Escape')

  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
  await expect(page.getByRole('button', { name: 'Çal', exact: true })).toBeVisible()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
  await expect(page.getByRole('button', { name: 'Çal', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('.settings-nav').getByRole('button', { name: 'Kütüphane ve dil' }).click()
  const menuTr = page.getByRole('dialog').getByRole('combobox', { name: 'Dil' })
  await expect(menuTr).toHaveValue('tr')
  await menuTr.selectOption('en')
  await page.keyboard.press('Escape')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

  expect(errors).toEqual([])
})

test('every language opens the app, no wider than a phone', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  test.setTimeout(20_000 + LANGUAGES.length * 3_000)
  for (const { code } of LANGUAGES) {
    await page.evaluate((lang) => localStorage.setItem('openstand:lang', lang), code)
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', code)
    await expect(page.locator('.phone-topbar')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), code).toBeLessThanOrEqual(0)
  }
  expect(errors).toEqual([])
})

test('offline in a narrow window, the bar at the bottom keeps all of its buttons in every language', async ({ page, context }) => {
  await page.setViewportSize({ width: 960, height: 700 })
  await page.goto('/')
  test.setTimeout(20_000 + LANGUAGES.length * 3_000)
  for (const { code } of LANGUAGES) {
    await page.evaluate((lang) => localStorage.setItem('openstand:lang', lang), code)
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', code)
    await context.setOffline(true)
    await expect(page.locator('.status-offline .offline-word')).toBeVisible()
    const github = await page.locator('.status-github').boundingBox()
    expect(github!.x + github!.width, code).toBeLessThanOrEqual(960)
    await context.setOffline(false)
  }
})
