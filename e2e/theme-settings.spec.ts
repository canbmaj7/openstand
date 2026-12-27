import { expect, showSettings, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
})

test('Settings switches theme (System / Paper / Stage) and accent colour, persists on reload, and keeps print black on white', async ({
  page,
}) => {
  const settingsBtn = page.getByRole('button', { name: 'Settings' })
  await settingsBtn.click()

  const dialog = page.getByRole('dialog', { name: 'Settings' })
  await expect(dialog).toBeVisible()

  const themeGroup = dialog.getByRole('group', { name: 'Theme' })
  await expect(themeGroup.getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true')

  // Switch to Stage (dark)
  await themeGroup.getByRole('button', { name: 'Stage' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'stage')
  const stageBg = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
  expect(stageBg).toBe('rgb(20, 19, 18)')

  // Select Stage mint accent (#7CC4A4)
  const accentGroup = dialog.getByRole('group', { name: 'Accent colour' })
  await accentGroup.getByRole('button', { name: 'Stage mint' }).click()
  await expect(accentGroup.getByRole('button', { name: 'Stage mint' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')

  // Reload -> theme & accent persist
  await page.reload()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'stage')
  const persistedAccent = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toUpperCase(),
  )
  expect(persistedAccent).toBe('#7CC4A4')

  // Print remains black on white even in Stage dark theme
  await page.emulateMedia({ media: 'print' })
  const printColors = await page.locator('.sheet').evaluate((el) => {
    const cs = getComputedStyle(el)
    return { bg: cs.backgroundColor, color: cs.color }
  })
  expect(printColors).toEqual({ bg: 'rgb(255, 255, 255)', color: 'rgb(0, 0, 0)' })

  // Switch back to screen and Paper (light)
  await page.emulateMedia({ media: 'screen' })
  await settingsBtn.click()
  await themeGroup.getByRole('button', { name: 'Paper' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper')
  const paperBg = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
  expect(paperBg).toBe('rgb(233, 229, 220)')
})

test('Right play panel does not overflow horizontally at desktop and compact wide widths', async ({ page }) => {
  const panel = page.locator('.play-panel')

  // Activate practice controls so longer option combinations are exercised
  await page.getByLabel('Change tempo').selectOption('2')
  await page.getByLabel('Speed up interval').selectOption('4')
  await page.getByLabel('Change key', { exact: true }).selectOption('3')
  await page.getByLabel('Key change interval').selectOption('4')
  await page.getByLabel('Hide chords').selectOption('gradual')

  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [1024, 768],
    [960, 800],
  ] as const) {
    await page.setViewportSize({ width, height })
    await expect(panel).toBeVisible()
    const dims = await panel.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }))
    expect(dims.scrollWidth, `overflow at ${width}x${height}`).toBeLessThanOrEqual(dims.clientWidth)

    const panelBox = await panel.boundingBox()
    const keySelectBox = await page.getByLabel('Key change interval').boundingBox()
    expect(panelBox).not.toBeNull()
    expect(keySelectBox).not.toBeNull()
    expect(keySelectBox!.x + keySelectBox!.width).toBeLessThanOrEqual(panelBox!.x + panelBox!.width + 1)
  }
})

test('Overflow menu shows Add to setlist and switches language at 820px in en and tr', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 800 })

  await page.getByRole('button', { name: 'Edit, share, view' }).click()
  const addBtn = page.getByRole('button', { name: 'Add to setlist' })
  await expect(addBtn).toBeVisible()
  const addBox = await addBtn.boundingBox()
  expect(addBox).not.toBeNull()
  expect(addBox!.x + addBox!.width).toBeLessThanOrEqual(820)

  await page.getByLabel('Language').selectOption('tr')
  const addBtnTr = page.getByRole('button', { name: 'Listeye ekle' })
  await expect(addBtnTr).toBeVisible()
  const addTrBox = await addBtnTr.boundingBox()
  expect(addTrBox).not.toBeNull()
  expect(addTrBox!.x + addTrBox!.width).toBeLessThanOrEqual(820)
})

test('Reset settings resets global preferences without changing current tune settings', async ({ page }) => {
  // Change tune-specific settings (tempo, key, swing, practice)
  await page.getByRole('button', { name: 'Faster' }).click()
  await page.getByLabel('Change key', { exact: true }).selectOption('5')
  await page.getByRole('button', { name: 'Settings' }).click()
  const dialog = page.getByRole('dialog', { name: 'Settings' })
  await showSettings(dialog, 'Playback')
  await dialog.getByLabel('Swing').selectOption('heavy')
  await showSettings(dialog, 'Appearance')
  await dialog.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Stage' }).click()
  await page.keyboard.press('Escape')

  await page.getByLabel('Hide chords').selectOption('all')

  // Reset all settings
  await page.getByRole('button', { name: 'Settings' }).click()
  await showSettings(dialog, 'Library and language')
  await dialog.getByRole('button', { name: 'Reset' }).click()
  await dialog.getByRole('button', { name: 'Yes' }).click()
  await page.keyboard.press('Escape')

  // Global preferences reset
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'stage')
  await expect(page.getByLabel('Hide chords')).toHaveValue('off')

  // Tune-specific settings remain untouched
  await expect(page.locator('.control-tempo .stepper-value')).toHaveText('145')
  await expect(page.getByLabel('Change key', { exact: true })).toHaveValue('5')
  await page.getByRole('button', { name: 'Settings' }).click()
  await showSettings(dialog, 'Playback')
  await expect(dialog.getByLabel('Swing')).toHaveValue('heavy')
})
