import { expect, test } from './fixtures'

test('piano voicings are shown, heard and remembered', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Play', exact: true }).first()).toBeEnabled({ timeout: 30_000 })
  await page.getByRole('button', { name: /^Chords/ }).first().click()
  const kinds = page.getByRole('group', { name: 'Piano voicing' })
  await expect(page.locator('.chords-piano')).toHaveCount(1)
  await kinds.getByRole('button', { name: 'Rootless' }).click()
  await expect(page.locator('.piano-voicing-notes b')).toHaveText(['Eb G A D', 'A D Eb G'])
  await kinds.getByRole('button', { name: 'Two hands' }).click()
  await expect(page.locator('.piano-voicing-notes b')).toHaveText(['F Eb', 'A D G'])
  await expect(page.locator('.piano-left')).toHaveCount(2)
  await page.getByRole('button', { name: 'Hear voicing 1' }).click()
  await page.reload()
  await page.getByRole('button', { name: /^Chords/ }).first().click()
  await expect(kinds.getByRole('button', { name: 'Two hands' })).toHaveAttribute('aria-pressed', 'true')
})
