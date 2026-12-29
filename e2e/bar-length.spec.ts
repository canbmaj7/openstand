import { expect, openSettings, test, type Page } from './fixtures'

const resetButton = (page: Page) =>
  page.getByRole('button', { name: "Reset to the tune's own tempo, key and repeats" })

const barLengthGroup = (page: Page) => page.getByRole('group', { name: 'Bar length' })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
})

test('Bar length Double is remembered per tune across reload, resets to Normal, and plays through bars', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))

  const group = barLengthGroup(page)
  const halfBtn = group.getByRole('button', { name: 'Half' })
  const normalBtn = group.getByRole('button', { name: 'Normal' })
  const doubleBtn = group.getByRole('button', { name: 'Double' })

  await expect(normalBtn).toHaveAttribute('aria-pressed', 'true')
  await expect(doubleBtn).toHaveAttribute('aria-pressed', 'false')

  await doubleBtn.click()
  await expect(doubleBtn).toHaveAttribute('aria-pressed', 'true')
  await expect(normalBtn).toHaveAttribute('aria-pressed', 'false')
  await expect(resetButton(page)).toBeVisible()

  // Another tune keeps its own Normal setting
  await page.getByText('Bossa Workout', { exact: true }).click()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Bossa Workout/)
  await expect(normalBtn).toHaveAttribute('aria-pressed', 'true')
  await expect(resetButton(page)).toHaveCount(0)

  // Return to Jazz Blues and reload: Double persists
  await page.getByText('Jazz Blues', { exact: true }).click()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Jazz Blues/)
  await expect(doubleBtn).toHaveAttribute('aria-pressed', 'true')

  await page.reload()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Jazz Blues/)
  await expect(doubleBtn).toHaveAttribute('aria-pressed', 'true')
  await expect(resetButton(page)).toBeVisible()

  // Turn off count-in and speed up tempo so playback advances cleanly through Bar 1 -> Bar 2 in Double mode
  await openSettings(page, 'Playback')
  await page.getByRole('dialog').getByLabel('Count-in', { exact: true }).selectOption('off')
  await page.keyboard.press('Escape')
  for (let i = 0; i < 8; i++) {
    await page.getByRole('button', { name: 'Faster' }).click()
  }

  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  await expect(page.locator('.panel-readout')).toContainText('Bar 1')
  await expect(page.locator('.panel-readout')).toContainText('Bar 2', { timeout: 15_000 })

  // Switching to Half while playing keeps playback running cleanly
  await halfBtn.click()
  await expect(halfBtn).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

  // Reset restores Normal
  await resetButton(page).click()
  await expect(normalBtn).toHaveAttribute('aria-pressed', 'true')
  await expect(resetButton(page)).toHaveCount(0)

  expect(errors).toEqual([])
})

test('Bar length is reachable in bottom sheet on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Playback controls' }).click()
  const group = barLengthGroup(page)
  await expect(group).toBeVisible()
  await group.getByRole('button', { name: 'Half' }).click()
  await expect(group.getByRole('button', { name: 'Half' })).toHaveAttribute('aria-pressed', 'true')
})
