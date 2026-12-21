import { expect, test } from './fixtures'

test('a favorite is found again after a reload', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  const star = page.getByRole('button', { name: 'Favorite', exact: true })
  const playlist = page.getByRole('combobox', { name: 'Playlist' })

  await playlist.selectOption({ label: 'Favorites' })
  await expect(page.getByText('No favorites yet.')).toBeVisible()
  await star.click()
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.tune')).toHaveCount(1)

  await page.reload()
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await star.click()
  await expect(star).toHaveAttribute('aria-pressed', 'false')
})

test('guitar voicings and left-handed diagrams are remembered', async ({ page }) => {
  await page.goto('/')
  await page.locator('.chord:not(.chord-nc)').first().click()
  const helper = page.getByLabel('Chord helper')
  await helper.getByRole('button', { name: 'Guitar', exact: true }).click()
  await helper.getByRole('button', { name: 'Drop 2' }).click()
  await expect(helper.locator('.chords-guitar')).toHaveCount(4)
  await helper.getByLabel('Left-handed').check()

  await page.reload()
  await page.locator('.chord:not(.chord-nc)').first().click()
  await expect(helper.getByRole('button', { name: 'Drop 2' })).toHaveAttribute('aria-pressed', 'true')
  await expect(helper.getByLabel('Left-handed')).toBeChecked()
})
