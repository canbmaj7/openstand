import { expect, test, type Page } from '@playwright/test'

const resetButton = (page: Page) =>
  page.getByRole('button', { name: "Reset to the tune's own tempo, key and repeats" })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
})

test('Swing in Settings persists across reload, resets back to Style, and disables when Style Lab is open', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))

  const settingsButton = page.getByRole('button', { name: 'Settings' })
  const swingSelect = page.getByLabel('Swing', { exact: true })

  await settingsButton.click()
  await expect(swingSelect).toHaveValue('')
  await expect(swingSelect.locator('option[value=""]')).toHaveText(/^Style \(/)

  await swingSelect.selectOption('heavy')
  await expect(swingSelect).toHaveValue('heavy')
  await page.keyboard.press('Escape')
  await expect(resetButton(page)).toBeVisible()

  await page.reload()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Jazz Blues/)
  await expect(resetButton(page)).toBeVisible()

  await settingsButton.click()
  await expect(swingSelect).toHaveValue('heavy')
  await page.keyboard.press('Escape')

  await resetButton(page).click()
  await expect(resetButton(page)).toHaveCount(0)

  await settingsButton.click()
  await expect(swingSelect).toHaveValue('')
  await expect(swingSelect.locator('option[value=""]')).toHaveText(/^Style \(/)
  await page.keyboard.press('Escape')

  // Style Lab disables the Swing override selector
  await page.getByRole('button', { name: /^(style )?lab$/i }).click()
  await expect(page.getByRole('region', { name: 'Style lab' })).toBeVisible()
  await settingsButton.click()
  await expect(swingSelect).toBeDisabled()

  expect(errors).toEqual([])
})
