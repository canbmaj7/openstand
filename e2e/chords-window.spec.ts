import { expect, test } from './fixtures'

test('the chords window can be kept open while the band plays, and moved', async ({ page }) => {
  await page.goto('/')
  const play = page.locator('.play-panel').getByRole('button', { name: 'Play', exact: true })
  await expect(play).toBeEnabled({ timeout: 20_000 })
  const open = page.getByRole('button', { name: 'Chords & scales' })
  const panel = page.locator('#chords')
  await open.click()
  await play.click()
  await expect(panel).toHaveCount(0)
  await open.click()
  await page.getByLabel('Keep open').check()
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(panel).toBeVisible()

  const bar = (await page.locator('.chords-window-bar').boundingBox())!
  const before = (await panel.boundingBox())!
  await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2)
  await page.mouse.down()
  await page.mouse.move(bar.x + bar.width / 2 - 200, bar.y + bar.height / 2 - 2000, { steps: 4 })
  await page.mouse.up()
  const after = (await panel.boundingBox())!
  expect(Math.round(before.x - after.x)).toBe(200)
  expect(after.y).toBeGreaterThanOrEqual(0) // never off the screen

  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)
})
