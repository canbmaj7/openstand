import { expect, test } from './fixtures'

test('a MusicXML melody is shown, mixed with the band and can be hidden', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  await page.getByRole('dialog', { name: 'Import tunes' }).locator('input[type="file"]').setInputFiles('tests/fixtures/melody.musicxml')
  await expect(page.locator('[aria-label="Melody Test chord chart"]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.melody')).toHaveCount(9)
  await expect(page.getByRole('slider', { name: 'Melody volume' })).toHaveValue('100')
  await page.getByRole('combobox', { name: 'Melody' }).selectOption('First and last chorus')

  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'Melody' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.melody')).toHaveCount(0)

  await page.locator('.tune', { hasText: 'Jazz Blues' }).first().click()
  await expect(page.getByRole('slider', { name: 'Melody volume' })).toHaveCount(0)
})
