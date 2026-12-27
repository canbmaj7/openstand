import { expect, test } from './fixtures'

test('a pad joins the band and gets its own fader', async ({ page }) => {
  await page.goto('/')
  const panel = page.locator('.play-panel')
  await expect(panel.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 20_000 })
  await expect(panel.getByLabel('Pad volume')).toHaveCount(0)
  await page.locator('.panel-more summary').click()
  await panel.getByLabel('Pad', { exact: true }).selectOption({ label: 'Strings' })
  await expect(panel.getByLabel('Pad volume')).toBeVisible()
  await panel.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(panel.locator('.readout')).toContainText('Bar 2', { timeout: 20_000 })
})

test('the exercises are one click away', async ({ page }) => {
  await page.goto('/')
  await page.locator('.library-menu').getByRole('button', { name: /Exercises/ }).click()
  await page.getByText('Minor Blues in All Keys', { exact: true }).click()
  await expect(page.locator('.sheet-title')).toHaveText('Minor Blues in All Keys')
  await expect(page.locator('[data-measure="0"] .sr-only').first()).toHaveText('C-7')
})
