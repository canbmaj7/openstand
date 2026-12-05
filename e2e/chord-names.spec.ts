import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
})

test('shows Roman numerals and Nashville numbers via Settings, persists across reload, and shows letters in Edit mode', async ({ page }) => {
  const firstMain = page.locator('[data-measure="0"] .chord-main').first()
  const secondMain = page.locator('[data-measure="1"] .chord-main').first()
  const altChord = page.locator('[data-measure="7"] .chord-alt').first()
  const settingsButton = page.getByRole('button', { name: 'Settings' })

  // Default: letter roots (Jazz Blues in F: F7, Bb7, ...)
  await expect(firstMain).toHaveText('F7')
  await expect(secondMain).toHaveText(/^B.*7$/)

  // Open Settings and switch to Roman numerals
  await settingsButton.click()
  const dialog = page.getByRole('dialog', { name: 'Settings' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Roman numerals' }).click()

  await expect(firstMain).toHaveText('I7')
  await expect(firstMain).not.toContainText('F')
  await expect(secondMain).toHaveText('IV7')
  await expect(secondMain).not.toContainText('B')
  await expect(altChord).toContainText('III7')
  await expect(altChord).not.toContainText('A')

  // Switch to Numbers and verify, then back to Roman numerals
  await dialog.getByRole('button', { name: 'Numbers' }).click()
  await expect(firstMain).toHaveText('17')
  await expect(secondMain).toHaveText('47')

  await dialog.getByRole('button', { name: 'Roman numerals' }).click()
  await expect(firstMain).toHaveText('I7')

  // Escape closes Settings
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()

  // Persists across reload
  await page.reload()
  await expect(firstMain).toHaveText('I7')
  await settingsButton.click()
  await expect(dialog.getByRole('button', { name: 'Roman numerals' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')

  // Editor mode shows letter chords, then closing returns to Roman numerals
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(firstMain).toHaveText('F7')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(firstMain).toHaveText('I7')
})
