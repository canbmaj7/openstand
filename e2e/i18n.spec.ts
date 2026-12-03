import { expect, test } from '@playwright/test'

// A Turkish browser still opens in English; the language menu in the top bar switches it
test.use({ locale: 'tr-TR' })

test('opens in English and switches language from the top bar, remembered across reloads', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

  const menu = page.getByRole('combobox', { name: 'Language' })
  await expect(menu).toHaveValue('en')
  await expect(menu.locator('option')).toHaveText(['English', 'Türkçe'])
  await menu.selectOption('tr')

  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
  await expect(page.getByRole('button', { name: 'Çal', exact: true })).toBeVisible()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
  await expect(page.getByRole('button', { name: 'Çal', exact: true })).toBeVisible()

  const menuTr = page.getByRole('combobox', { name: 'Dil' })
  await expect(menuTr).toHaveValue('tr')
  await menuTr.selectOption('en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

  expect(errors).toEqual([])
})
