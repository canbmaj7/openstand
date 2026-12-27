import { expect, test } from './fixtures'

test('an intro leads in, the band plays on until the last chorus is asked for, and then ends', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/')
  const panel = page.locator('.play-panel')
  await expect(panel.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 20_000 })
  await panel.getByRole('switch', { name: 'Play until stopped' }).click()
  await panel.getByLabel('Intro').selectOption('4')
  await panel.getByRole('switch', { name: 'First chorus in two' }).click()
  await panel.getByLabel('Comping', { exact: true }).selectOption('busy')
  await expect(panel.locator('.stat-value', { hasText: '∞' })).toBeVisible()
  for (let i = 0; i < 32; i++) await panel.getByRole('button', { name: 'Faster' }).click()

  await panel.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(panel.locator('.readout')).toContainText('Intro')
  await expect(panel.locator('.readout')).toContainText('Chorus 1', { timeout: 10_000 })
  await panel.getByRole('button', { name: 'Last chorus' }).click()
  await expect(panel.getByRole('button', { name: 'Last chorus' })).toHaveCount(0)
  // The band comes to its end by itself
  await expect(panel.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 25_000 })
})
