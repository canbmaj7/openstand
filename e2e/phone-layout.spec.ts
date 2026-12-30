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
    const phone = viewport.width <= 600 // one button for all four sheets; a tablet has a button for each
    const tools = page.getByRole('button', { name: 'Playback controls' })
    await (phone ? tools : page.getByRole('button', { name: /^Style:/ })).click()
    const sheet = page.getByRole('dialog', { name: 'Playback controls' })
    await expect(sheet).toBeVisible()
    await expect(sheet.getByRole('combobox', { name: 'Style' })).toBeVisible()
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
    await expect(phone ? page.locator('.phone-readout-keys') : page.getByRole('button', { name: /Practice/ })).toContainText('12 keys')
    if (phone) {
      await tools.click() // opens where it was left
      await expect(sheet.getByRole('tab', { name: 'Chords' })).toHaveAttribute('aria-selected', 'true')
      await sheet.getByRole('button', { name: 'Close' }).click()
    }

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

for (const width of [320, 360, 393]) {
  test(`${width}px wide: the title is in the middle, and tempo, choruses and key stand in one line without touching`, async ({ page }) => {
    await page.setViewportSize({ width, height: 681 })
    await page.goto('/')
    const title = (await page.locator('.phone-topbar-title').boundingBox())!
    expect(Math.abs(title.x + title.width / 2 - width / 2)).toBeLessThanOrEqual(1)

    await page.getByRole('button', { name: 'Playback controls' }).click()
    const sheet = page.getByRole('dialog', { name: 'Playback controls' })
    await sheet.getByLabel('Key', { exact: true }).selectOption('1') // the widest name
    const boxes = await sheet.locator('.panel-stats .stat-step').evaluateAll((all) => all.map((b) => b.getBoundingClientRect().toJSON() as DOMRect))
    expect(boxes).toHaveLength(6)
    for (const [i, box] of boxes.entries()) {
      expect(Math.abs(box.top - boxes[0].top)).toBeLessThanOrEqual(1)
      expect(box.left).toBeGreaterThanOrEqual(i ? boxes[i - 1].right + 4 : 0)
    }
    expect(boxes[5].right).toBeLessThanOrEqual(width)
  })
}

test('says when it is offline, also when only the site is blocked, and stops saying so', async ({ page, context }) => {
  await page.setViewportSize({ width: 393, height: 681 })
  await page.goto('/')
  await expect(page.locator('.sheet-title')).toBeVisible()
  const note = page.locator('.phone-offline')
  await expect(note).toBeEmpty()

  await context.setOffline(true)
  await expect(note).toContainText('Offline')
  await context.setOffline(false)
  await expect(note).toBeEmpty()

  // The browser believes it is connected, and nothing comes from the site
  await page.route('**/robots.txt', (route) => route.abort())
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(note).toContainText('Offline')
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(page.locator('.status-offline')).toContainText('Offline')
})

test('on a phone: a copy says so quietly, the library still opens, and a setlist shows its tunes before its tools', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Edit, share, view' }).click()
  const menu = page.getByRole('dialog', { name: 'Edit, share, view' })
  await menu.getByRole('button', { name: 'Duplicate' }).click()
  await expect(page.getByText(/is among your tunes/)).toBeVisible()
  await expect(page.locator('.phone-play .readout-error')).toHaveCount(0)

  await page.getByRole('button', { name: 'Edit, share, view' }).click()
  await menu.getByRole('button', { name: 'Add to setlist' }).click()
  await menu.getByRole('button', { name: /New setlist/ }).click()
  await menu.getByRole('textbox').fill('Friday')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Setlists' }).click()
  await page.getByRole('button', { name: /^Friday/ }).click()
  await expect(page.locator('.setlist-tune')).toBeInViewport({ ratio: 0.9 })
  await expect(page.getByRole('button', { name: 'Rename' })).toBeHidden()
  await page.getByRole('button', { name: 'More', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Rename' })).toBeVisible()
  await assertNoOverflow(page)
})

test('on a phone the band can be paused with the mixer open', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 20_000 })
  await page.getByRole('button', { name: 'Playback controls' }).click()
  const sheet = page.getByRole('dialog', { name: 'Playback controls' })
  await sheet.getByRole('tab', { name: 'Mixer' }).click()
  await sheet.getByRole('button', { name: 'Play', exact: true }).click()
  await sheet.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(sheet.getByRole('button', { name: 'Pause', exact: true })).toBeHidden()
})
