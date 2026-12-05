import { expect, test } from '@playwright/test'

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
  await page.getByRole('button', { name: 'More', exact: true }).click()
  await page.getByLabel('Speed up interval').selectOption('4')
  await page.getByLabel('Keys', { exact: true }).selectOption('3')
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

test('Top bar shows proper short Add to setlist label at 820px in en and tr', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 800 })

  const addBtn = page.getByRole('button', { name: 'Add to setlist' })
  await expect(addBtn).toHaveAttribute('title', 'Add current tune to a setlist')
  await expect(addBtn.locator('.topbar-short')).toBeVisible()
  await expect(addBtn.locator('.topbar-short')).toHaveText('+ Setlist')

  await page.getByLabel('Language').selectOption('tr')
  const addBtnTr = page.getByRole('button', { name: 'Listeye ekle' })
  await expect(addBtnTr).toHaveAttribute('title', 'Açık parçayı bir listeye ekle')
  await expect(addBtnTr.locator('.topbar-short')).toBeVisible()
  await expect(addBtnTr.locator('.topbar-short')).toHaveText('+ Liste')
})

test('Reset settings resets global preferences without changing current tune settings', async ({ page }) => {
  // Change tune-specific settings (tempo, key, swing, practice)
  await page.getByRole('button', { name: 'Faster' }).click()
  await page.getByLabel('Keys', { exact: true }).selectOption('5')
  await page.getByRole('button', { name: 'Settings' }).click()
  const dialog = page.getByRole('dialog', { name: 'Settings' })
  await dialog.getByLabel('Swing').selectOption('heavy')
  await dialog.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Stage' }).click()
  await page.keyboard.press('Escape')

  await page.getByLabel('Hide chords').selectOption('all')

  // Reset all settings
  await page.getByRole('button', { name: 'Settings' }).click()
  await dialog.getByRole('button', { name: 'Reset' }).click()
  await dialog.getByRole('button', { name: 'Yes' }).click()
  await page.keyboard.press('Escape')

  // Global preferences reset
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'stage')
  await expect(page.getByLabel('Hide chords')).toHaveValue('off')

  // Tune-specific settings remain untouched
  await expect(page.locator('.control-tempo .stepper-value')).toHaveText('145')
  await expect(page.getByLabel('Keys', { exact: true })).toHaveValue('5')
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(dialog.getByLabel('Swing')).toHaveValue('heavy')
})
