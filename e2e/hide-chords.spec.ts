import { expect, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /chord chart$/ }).or(page.locator('[aria-label$="chord chart"]')).first()).toBeVisible()
})

test('Hide chords = All hides all chords while playing, restores them on stop, and persists across reload', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))

  const hideSelect = page.getByLabel('Memorize')
  await expect(hideSelect).toHaveValue('off')
  await hideSelect.selectOption('all')
  await expect(hideSelect).toHaveValue('all')

  const playBtn = page.getByRole('button', { name: 'Play', exact: true })
  await expect(playBtn).toBeEnabled({ timeout: 20_000 })
  await playBtn.click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()

  const chartChords = page.locator('.sheet .chord')
  const count = await chartChords.count()
  expect(count).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    await expect(chartChords.nth(i).locator('.sr-only')).toHaveText('Hidden chord')
  }

  // Clicking a hidden chord must not open the chord helper
  await chartChords.first().click()
  await expect(page.getByLabel('Chord helper')).not.toBeVisible()

  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

  await expect(chartChords.first().locator('.sr-only')).not.toHaveText('Hidden chord')

  // Setting persists after page reload
  await page.reload()
  await expect(page.getByRole('img', { name: /chord chart$/ }).or(page.locator('[aria-label$="chord chart"]')).first()).toBeVisible()
  await expect(page.getByLabel('Memorize')).toHaveValue('all')

  expect(errors).toEqual([])
})

test('turning Memorize on moves nothing in the bar above the chart, at any width', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  const places = () => page.locator('.topbar > *').evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().width)))
  for (const width of [1920, 1840, 1760, 1680, 1600, 1500]) {
    await page.setViewportSize({ width, height: 900 })
    await page.waitForTimeout(150)
    const before = await places()
    for (const mode of ['gradual', 'all', 'off']) {
      await page.locator('.topbar').getByLabel('Memorize').selectOption(mode)
      await page.waitForTimeout(100)
      expect(await places()).toEqual(before)
    }
  }
})
