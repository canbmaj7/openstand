import { expect, test } from './fixtures'

test('trading fours: the stand says when it is your turn', async ({ page }) => {
  await page.goto('/')
  const play = page.getByRole('button', { name: 'Play', exact: true })
  await expect(play).toBeEnabled({ timeout: 20_000 })
  await page.getByLabel('Trade', { exact: true }).selectOption('4')
  await page.getByLabel('Comping', { exact: true }).selectOption('long')
  // From the last bar of the band's four, so the turn comes within a bar
  await page.locator('.chord').filter({ has: page.locator('.sr-only', { hasText: /^C/ }) }).first().click()
  await play.click()
  await expect(page.locator('.readout-turn')).toHaveText('Your turn', { timeout: 15_000 })
  await expect(page.getByLabel('Trade', { exact: true })).toHaveValue('4')
})

test('speed up offers the way back down only when the tempo climbs', async ({ page }) => {
  await page.goto('/')
  const back = page.getByRole('switch', { name: 'Then back down' })
  await expect(back).toHaveCount(0)
  await page.getByRole('button', { name: 'More', exact: true }).click()
  await back.click()
  await expect(back).toHaveAttribute('aria-checked', 'true')
})

for (const width of [1280, 390]) {
  test(`library search finds a ii V I and shows its bar at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    if (width < 960) await page.getByRole('button', { name: 'Library', exact: true }).click()
    await page.getByRole('searchbox', { name: 'Search tunes' }).fill('ii V I')
    const tunes = page.locator('.library-list .tune')
    await expect(tunes.first()).toContainText(/bar \d+/)
    expect(await tunes.count()).toBeGreaterThan(1)
    await page.getByRole('searchbox', { name: 'Search tunes' }).fill('zzz qqq')
    await expect(tunes).toHaveCount(0)
  })
}
