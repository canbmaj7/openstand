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
  await expect(menu.locator('option')).toHaveText(['English', 'Türkçe'])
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
