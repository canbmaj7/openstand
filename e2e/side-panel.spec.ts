import { expect, openSettings, showSettings, test } from './fixtures'

test('closed, the panel leaves a bar under the chart that plays, and it stays closed', async ({ page }) => {
  await page.goto('/')
  const panel = page.locator('.play-panel')
  const bar = page.locator('.play-bar')
  await expect(panel).toBeVisible()
  await expect(bar).toHaveCount(0)

  await page.locator('.topbar').getByRole('button', { name: 'Band panel' }).click()
  await expect(panel).toHaveCount(0)
  await bar.getByRole('button', { name: 'Faster' }).click()
  await expect(bar.getByRole('button', { name: 'Tap tempo, 145 BPM' })).toBeVisible()
  await expect(bar.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 20_000 })
  await bar.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(bar.locator('.readout')).toContainText('Bar 2', { timeout: 20_000 })
  await bar.getByRole('button', { name: 'Stop' }).click()

  await page.reload()
  await expect(bar).toBeVisible()
  await bar.getByRole('button', { name: 'Band panel' }).click()
  await expect(panel).toBeVisible()
  await expect(bar).toHaveCount(0)
})

test('the metronome, the count-in and an instrument are chosen beside the chart', async ({ page }) => {
  await page.goto('/')
  const panel = page.locator('.play-panel')
  await expect(panel.getByRole('slider', { name: 'Metronome volume' })).toHaveCount(0)
  await panel.getByLabel('Metronome', { exact: true }).selectOption('backbeat')
  await expect(panel.getByRole('slider', { name: 'Metronome volume' })).toBeVisible()
  await panel.getByRole('group', { name: 'Count-in' }).getByRole('button', { name: '2 bars' }).click()
  await panel.getByLabel('Bass sound').selectOption({ label: 'Fretless' })

  // The settings tell the same
  await openSettings(page, 'Playback')
  const dialog = page.getByRole('dialog', { name: 'Settings' })
  await expect(dialog.getByLabel('Count-in', { exact: true })).toHaveValue('2')
  await expect(dialog.getByRole('switch', { name: 'Click' })).toHaveAttribute('aria-checked', 'true')
  await showSettings(dialog, 'Sounds')
  await expect(dialog.getByLabel('Bass sound')).toHaveValue('35')
})

test('a loop is a section, or bars picked on the chart', async ({ page }) => {
  await page.goto('/')
  const loop = page.locator('.play-panel').getByLabel('Loop')
  await loop.selectOption('pick')
  await page.locator('[data-measure="1"]').first().click()
  await page.locator('[data-measure="2"]').first().click()
  await expect(loop).toHaveValue('bars')
  await loop.selectOption('all')
  await expect(loop).toHaveValue('all')
})

test('on a full HD screen the panel is seen whole', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 960 })
  await page.goto('/')
  const panel = page.locator('.play-panel')
  await expect(panel).toBeVisible()
  expect(await panel.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0)
})
