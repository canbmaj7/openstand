import { expect, test, type Page } from './fixtures'

async function assertNoOverflow(page: Page) {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(dims.scrollWidth).toBeLessThanOrEqual(dims.clientWidth)
}

for (const viewport of [
  { width: 390, height: 844, label: 'phone 390x844' },
  { width: 820, height: 1180, label: 'iPad portrait 820x1180' },
]) {
  test(`${viewport.label}: stand, sheets, library <-> stand navigation, and all panel features work without overflow`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    await page.goto('/')
    await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
    await assertNoOverflow(page)

    // Play button is reachable and visible
    const playBtn = page.getByRole('button', { name: 'Play', exact: true })
    await expect(playBtn).toBeVisible()
    await expect(playBtn).toBeEnabled({ timeout: 20_000 })

    // Touch targets >= 44px on primary controls
    for (const locator of [
      page.getByRole('button', { name: 'Back to library' }),
      page.getByRole('button', { name: 'Edit, share, view' }),
      playBtn,
      page.getByRole('button', { name: 'Library', exact: true }),
      page.getByRole('button', { name: 'Stand', exact: true }),
    ]) {
      const box = await locator.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.height).toBeGreaterThanOrEqual(44)
      expect(box!.width).toBeGreaterThanOrEqual(44)
    }

    // Overflow menu has Edit, Share, Add to setlist, Style lab, Full screen, Settings, What's new, GitHub, Language
    await page.getByRole('button', { name: 'Edit, share, view' }).click()
    const menu = page.getByRole('dialog', { name: 'Edit, share, view' })
    await expect(menu.getByRole('button', { name: 'Edit', exact: true })).toBeVisible()
    await expect(menu.getByRole('button', { name: 'Share', exact: true })).toBeVisible()
    await expect(menu.getByRole('button', { name: 'Add to setlist' })).toBeVisible()
    await expect(menu.getByRole('button', { name: 'Style lab' })).toBeVisible()
    await expect(menu.getByRole('button', { name: 'Full screen' })).toBeVisible()
    await expect(menu.getByRole('button', { name: 'Settings' })).toBeVisible()
    await expect(menu.getByRole('button', { name: "What's new" })).toBeVisible()
    await expect(menu.getByRole('link', { name: 'GitHub' })).toBeVisible()
    await expect(menu.getByLabel('Language')).toBeVisible()
    await assertNoOverflow(page)

    // Share subview inside menu
    await menu.getByRole('button', { name: 'Share', exact: true }).click()
    await expect(menu.getByRole('button', { name: /Print or save as PDF/ })).toBeVisible()
    await menu.getByRole('button', { name: /Back/ }).click()

    // Add to setlist subview inside menu
    await menu.getByRole('button', { name: 'Add to setlist' }).click()
    await expect(menu.getByRole('button', { name: /New setlist/ })).toBeVisible()
    await page.keyboard.press('Escape')

    // Tune sheet: Style + Bar length + Tempo/Choruses/Key steppers
    await page.getByRole('button', { name: /^Style:/ }).click()
    const sheet = page.getByRole('dialog', { name: 'Playback controls' })
    await expect(sheet).toBeVisible()
    await expect(sheet.getByLabel('Style')).toBeVisible()
    await expect(sheet.getByRole('group', { name: 'Bar length' })).toBeVisible()
    await sheet.getByRole('group', { name: 'Bar length' }).getByRole('button', { name: 'Double' }).click()
    await expect(sheet.getByRole('group', { name: 'Bar length' }).getByRole('button', { name: 'Double' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await assertNoOverflow(page)

    // Mixer sheet: Master, parts, Reverb, Substitutions, Reset mixer
    await sheet.getByRole('tab', { name: 'Mixer' }).click()
    await expect(sheet.getByRole('slider', { name: 'Master volume' })).toBeVisible()
    await expect(sheet.getByRole('slider', { name: 'Reverb' })).toBeVisible()
    const subsSwitch = sheet.getByRole('switch', { name: 'Substitutions' })
    await expect(subsSwitch).toBeVisible()
    await subsSwitch.click()
    await expect(subsSwitch).toHaveAttribute('aria-checked', 'true')
    await sheet.getByRole('slider', { name: 'Master volume' }).fill('80')
    await expect(sheet.getByRole('button', { name: 'Reset mixer' })).toBeEnabled()
    await sheet.getByRole('button', { name: 'Reset mixer' }).click()
    await expect(sheet.getByRole('slider', { name: 'Master volume' })).toHaveValue('100')
    await assertNoOverflow(page)

    // Practice sheet: Speed up, Keys, Loop, Hide chords, Mode
    await sheet.getByRole('tab', { name: 'Practice' }).click()
    await expect(sheet.getByLabel('Speed up interval')).toBeVisible()
    await expect(sheet.getByLabel('Keys', { exact: true })).toBeVisible()
    await expect(sheet.getByRole('button', { name: 'Choose bars' })).toBeVisible()
    await expect(sheet.getByLabel('Memorize')).toBeVisible()
    await expect(sheet.getByLabel('Mode')).toBeVisible()
    await sheet.getByLabel('Keys', { exact: true }).selectOption('5')
    await assertNoOverflow(page)

    // Chords & scales sheet
    await sheet.getByRole('tab', { name: 'Chords' }).click()
    await expect(sheet.getByLabel('Chord helper')).toBeVisible()
    await expect(sheet.getByRole('heading', { name: 'F7' })).toBeVisible()
    await expect(sheet.getByText('Scales', { exact: true })).toBeVisible()
    await assertNoOverflow(page)
    await sheet.getByRole('button', { name: 'Close' }).click()
    await expect(sheet).toBeHidden()

    // Active Practice summary shown on Stand
    await expect(page.getByRole('button', { name: /Practice/ })).toContainText('12 keys')

    // Navigate Stand -> Library via Back to library button
    await page.getByRole('button', { name: 'Back to library' }).click()
    await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Import' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'New' })).toBeVisible()
    await expect(page.getByLabel('Sort tunes')).toBeVisible()
    await expect(page.getByLabel('Playlist')).toBeVisible()
    await assertNoOverflow(page)

    // Now-playing mini bar is visible and returns to Stand
    const nowPlaying = page.getByRole('button', { name: /Now playing: Jazz Blues, open stand/ })
    await expect(nowPlaying).toBeVisible()
    await nowPlaying.click()
    await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()

    // Library search and tune selection via bottom nav
    await page.getByRole('button', { name: 'Library', exact: true }).click()
    await page.getByLabel('Search tunes').fill('bossa')
    await page.getByText('Bossa Workout', { exact: true }).click()
    await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Bossa Workout/)
    await assertNoOverflow(page)

    // Setlists tab via bottom nav
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Setlists' }).click()
    await expect(page.getByRole('button', { name: 'New setlist' })).toBeVisible()
    await assertNoOverflow(page)

    // Settings dialog reachable and switches to Stage theme
    await page.getByRole('button', { name: 'Settings' }).click()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await expect(settings).toBeVisible()
    await settings.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Stage' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'stage')
    const stageBg = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
    expect(stageBg).toBe('rgb(20, 19, 18)')
    await settings.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Stand', exact: true }).click()
    await assertNoOverflow(page)
  })
}

test('a phone on its side shows the chords of two lines and more', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await expect(page.locator('.sheet-title')).toBeVisible()
  await assertNoOverflow(page)
  await expect(page.locator('[data-measure="7"]')).toBeInViewport({ ratio: 0.9 })
})
