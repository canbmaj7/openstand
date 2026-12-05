import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /chord chart$/ }).or(page.locator('[aria-label$="chord chart"]')).first()).toBeVisible()
})

test('Settings has Click switch that defaults to off, adjusts Click volume, and persists across reloads', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  const settingsButton = page.getByRole('button', { name: 'Settings' })
  await settingsButton.click()

  const clickSwitch = page.getByRole('switch', { name: 'Click' })
  const clickSlider = page.getByRole('slider', { name: 'Click volume' })
  await expect(clickSwitch).toHaveAttribute('aria-checked', 'false')
  await expect(clickSlider).toBeDisabled()

  // Enable Click and adjust volume
  await clickSwitch.click()
  await expect(clickSwitch).toHaveAttribute('aria-checked', 'true')
  await expect(clickSlider).toBeEnabled()
  await clickSlider.fill('80')
  await expect(clickSlider).toHaveValue('80')
  await page.keyboard.press('Escape')

  await page.reload()
  await expect(page.getByRole('img', { name: /chord chart$/ }).or(page.locator('[aria-label$="chord chart"]')).first()).toBeVisible()

  await settingsButton.click()
  await expect(page.getByRole('switch', { name: 'Click' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('slider', { name: 'Click volume' })).toHaveValue('80')
  await page.keyboard.press('Escape')

  // Legacy saved settings without a click key keep Click off by default
  await page.evaluate(() => {
    localStorage.setItem('openstand:muted', JSON.stringify({ bass: false, comp: false, drums: false }))
  })
  await page.reload()
  await expect(page.getByRole('img', { name: /chord chart$/ }).or(page.locator('[aria-label$="chord chart"]')).first()).toBeVisible()
  await settingsButton.click()
  await expect(page.getByRole('switch', { name: 'Click' })).toHaveAttribute('aria-checked', 'false')

  expect(errors).toEqual([])
})
