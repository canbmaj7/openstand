import { expect, openSettings, test, writeBarByBar } from './fixtures'

test('lyrics typed in the editor show under the bar and can be hidden from the Aa menu', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.goto('/')
  const sheet = page.locator('[aria-label$="chord chart"]').first()
  await expect(sheet).toBeVisible()
  await expect(page.locator('.bar-lyrics')).toHaveCount(0)

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await writeBarByBar(page)
  await page.locator('[data-measure="1"]').click()
  await page.getByRole('textbox', { name: 'Lyrics' }).fill('Practice the guide tones')
  const lyric = page.locator('[data-measure="1"] .bar-lyrics')
  await expect(lyric).toHaveText('Practice the guide tones')
  await expect(sheet).toHaveClass(/sheet-lyrics/)

  // The words sit under the bar, not on top of the chords
  const barBox = await page.locator('[data-measure="1"]').boundingBox()
  const lyricBox = await lyric.boundingBox()
  expect(lyricBox!.y).toBeGreaterThanOrEqual(barBox!.y + barBox!.height - 1)

  await page.getByRole('button', { name: 'Save to My tunes' }).click()
  await expect(lyric).toHaveText('Practice the guide tones')

  // Hide from Settings; the choice is kept after a reload
  await openSettings(page, 'Chart')
  const dialog = page.getByRole('dialog', { name: 'Settings' })
  const lyricsSwitch = dialog.getByRole('switch', { name: 'Lyrics' })
  await expect(lyricsSwitch).toHaveAttribute('aria-checked', 'true')
  await lyricsSwitch.click()
  await expect(lyricsSwitch).toHaveAttribute('aria-checked', 'false')
  await page.keyboard.press('Escape')
  await expect(page.locator('.bar-lyrics')).toHaveCount(0)
  await expect(sheet).not.toHaveClass(/sheet-lyrics/)

  await page.reload()
  await expect(sheet).toBeVisible()
  await expect(page.locator('.bar-lyrics')).toHaveCount(0)
  await openSettings(page, 'Chart')
  await expect(dialog.getByRole('switch', { name: 'Lyrics' })).toHaveAttribute('aria-checked', 'false')
  await dialog.getByRole('switch', { name: 'Lyrics' }).click()
  await page.keyboard.press('Escape')
  await expect(lyric).toHaveText('Practice the guide tones')

  expect(errors).toEqual([])
})

test('Enter in the Lyrics field moves on to the next bar and keeps typing words', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await writeBarByBar(page)
  await page.locator('[data-measure="0"]').click()

  const lyrics = page.getByRole('textbox', { name: 'Lyrics' })
  await lyrics.fill('one')
  await lyrics.press('Enter')
  await expect(page.locator('[data-measure="1"]')).toHaveClass(/bar-selected/)
  await expect(lyrics).toBeFocused()
  await page.keyboard.type('two')
  await lyrics.press('Shift+Enter')
  await expect(page.locator('[data-measure="0"]')).toHaveClass(/bar-selected/)
  await expect(lyrics).toHaveValue('one')
  await expect(lyrics).toBeFocused()

  await expect(page.locator('[data-measure="0"] .bar-lyrics')).toHaveText('one')
  await expect(page.locator('[data-measure="1"] .bar-lyrics')).toHaveText('two')
})
