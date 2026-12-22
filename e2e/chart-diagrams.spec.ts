import { expect, test } from './fixtures'

test('diagrams stand under the chords once they are chosen, and stay after a reload', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await expect(page.locator('.chart-diagram')).toHaveCount(0)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Chord diagrams in the chart').selectOption('guitar')
  await page.keyboard.press('Escape')
  const chords = await page.locator('.sheet .chord').count()
  await expect(page.locator('.sheet .chart-diagram svg')).toHaveCount(chords)
  await page.reload()
  await expect(page.locator('.sheet .chart-diagram svg')).toHaveCount(chords)
})

test('any chord can be looked up', async ({ page }) => {
  await page.goto('/')
  await page.locator('.sheet .chord').first().click()
  const search = page.getByLabel('Look up a chord')
  await search.fill('F#m7b5')
  await expect(page.locator('.chords-tones')).toHaveText('F# A C E')
  await search.fill('qqq')
  await expect(page.getByText('Not a chord OpenStand knows')).toBeVisible()
})
