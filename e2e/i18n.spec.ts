import { expect, test } from '@playwright/test'

test('switches UI language between English and Türkçe and persists across reload', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Chord names and font' }).click()
  const popover = page.locator('#chord-display')
  await popover.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'Türkçe' }).click()

  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
  await expect(page.getByRole('button', { name: 'Çal', exact: true })).toBeVisible()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
  await expect(page.getByRole('button', { name: 'Çal', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Akor adları ve yazı tipi' }).click()
  await popover.getByRole('group', { name: 'Dil' }).getByRole('button', { name: 'English' }).click()

  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

  expect(errors).toEqual([])
})
