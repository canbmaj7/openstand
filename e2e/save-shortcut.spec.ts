import { expect, test } from './fixtures'

test('Ctrl+S saves the tune being edited, Ctrl+K searches', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play', exact: true }).first()).toBeEnabled({ timeout: 30_000 })
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('button', { name: 'Write the chords' }).click()
  await page.getByRole('button', { name: 'As text' }).click()
  const text = page.locator('.editor textarea')
  await text.fill('Dm7 | Q9 |]')
  await page.keyboard.press('Control+s')
  await expect(page.locator('.editor')).toBeVisible() // not with a chord that can't be read
  await text.fill('Dm7 | G7 |]')
  await page.keyboard.press('Control+s')
  await expect(page.locator('.editor')).toHaveCount(0)
  await expect(page.locator('.sheet .bar')).toHaveCount(2)

  await page.keyboard.press('Control+k')
  await expect(page.locator('.topbar-search input')).toBeFocused()
})
