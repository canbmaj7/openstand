import { expect, openSettings, test } from './fixtures'

test('pause keeps the place, stop gives it up', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/')
  const panel = page.locator('.play-panel')
  await expect(panel.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 20_000 })
  await page.locator('.sheet').click({ position: { x: 5, y: 5 } })
  for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowUp')
  await panel.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(panel.locator('.readout')).toContainText('Bar 4', { timeout: 20_000 })
  await panel.getByRole('button', { name: 'Pause' }).click()
  await expect(panel.locator('.readout')).toContainText('Paused at bar')
  await expect(page.locator('.sheet .bar-highlight')).toHaveCount(1) // the sheet keeps the place

  await panel.getByRole('button', { name: 'Go on' }).click()
  await expect(panel.locator('.readout')).toContainText(/Bar [45]/)
  await page.keyboard.press('p')
  await expect(panel.locator('.readout')).toContainText('Paused')
  await panel.getByRole('button', { name: 'Stop' }).click()
  await expect(panel.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await expect(panel.locator('.readout')).toContainText('12 bars')
})

test('keys for the library, the choruses and the list of keys', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await page.keyboard.press(']')
  await expect(page.locator('.readout').first()).toContainText('× 4')
  await page.keyboard.press('[')
  await expect(page.locator('.readout').first()).toContainText('× 3')
  await page.keyboard.press('?')
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' }).getByText('Tap tempo')).toBeVisible()
  await page.keyboard.press('Escape')
  const settings = await openSettings(page, 'Library and language')
  await settings.getByRole('button', { name: 'Close' }).click()
  await expect(settings).toHaveCount(0)
  await page.keyboard.press('?') // the button that opened the settings has the focus again
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.press('/')
  await expect(page.locator('.list-search input')).toBeFocused()
  await page.keyboard.type('blues')
  await expect(page.locator('.tune').first()).toContainText(/blues/i)
})

test('a practice key is put on another, the two change places, and it stays so', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet-title')).toBeVisible()
  await page.keyboard.press('?')
  const keys = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  await keys.getByRole('button', { name: 'Full screen: F. Change' }).click()
  await page.keyboard.press('Control+b') // not one to choose
  await expect(keys.getByText('Press a key')).toBeVisible()
  await page.keyboard.press('Escape') // stops only the choosing
  await expect(keys.getByText('Press a key')).toHaveCount(0)
  await keys.getByRole('button', { name: 'Full screen: F. Change' }).click()
  await page.keyboard.press('e')
  await expect(keys.getByRole('status')).toHaveText(/is now on F\.$/)
  await page.keyboard.press('Escape')
  await expect(keys).toHaveCount(0)

  await page.reload()
  await expect(page.locator('.sheet-title')).toBeVisible()
  await page.keyboard.press('f')
  await expect(page.locator('.editor')).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()

  await page.keyboard.press('?')
  await keys.getByRole('button', { name: 'Usual keys' }).click()
  await expect(keys.getByRole('button', { name: 'Full screen: F. Change' })).toBeVisible()
  await expect(keys.getByRole('button', { name: 'Usual keys' })).toHaveCount(0)
})
