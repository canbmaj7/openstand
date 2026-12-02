import { expect, test } from '@playwright/test'

test('lyrics typed in the editor show under the bar and can be hidden from the Aa menu', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.goto('/')
  const sheet = page.locator('[aria-label$="chord chart"]').first()
  await expect(sheet).toBeVisible()
  await expect(page.locator('.bar-lyrics')).toHaveCount(0)

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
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

  // Hide from the Aa menu; the choice is kept after a reload
  await page.getByRole('button', { name: 'Chord names and font' }).click()
  const popover = page.locator('#chord-display')
  await popover.getByRole('group', { name: 'Lyrics' }).getByRole('button', { name: 'Hide' }).click()
  await expect(page.locator('.bar-lyrics')).toHaveCount(0)
  await expect(sheet).not.toHaveClass(/sheet-lyrics/)
  await page.keyboard.press('Escape')

  await page.reload()
  await expect(sheet).toBeVisible()
  await expect(page.locator('.bar-lyrics')).toHaveCount(0)
  await page.getByRole('button', { name: 'Chord names and font' }).click()
  await popover.getByRole('group', { name: 'Lyrics' }).getByRole('button', { name: 'Show' }).click()
  await expect(lyric).toHaveText('Practice the guide tones')

  expect(errors).toEqual([])
})
