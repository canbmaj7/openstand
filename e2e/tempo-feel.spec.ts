import { expect, test } from './fixtures'

test('a much faster tempo while playing goes on from the same spot', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/')
  const panel = page.locator('.play-panel')
  const readout = panel.locator('.readout')
  await expect(panel.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 20_000 })
  await page.locator('.sheet').click({ position: { x: 5, y: 5 } })
  await panel.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(readout).toContainText('Bar 3', { timeout: 20_000 })
  for (let i = 0; i < 24; i++) await panel.getByRole('button', { name: 'Faster' }).click() // 140 to 260
  await expect(panel.locator('.stat-value').first()).toContainText('260')
  // The band takes the new feel a moment later: no count-in, no first bar
  const seen: string[] = []
  for (let i = 0; i < 12; i++) {
    seen.push((await readout.textContent()) ?? '')
    await page.waitForTimeout(150)
  }
  expect(seen.filter((text) => !/Bar ([3-9]|1[0-2])\b/.test(text))).toEqual([])
  await expect(panel.getByRole('button', { name: 'Stop' })).toBeVisible()
})
