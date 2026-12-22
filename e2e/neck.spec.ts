import { expect, test } from './fixtures'

test('the neck shows the arpeggio and the scale of the chord, and turns for left-handed players', async ({ page }) => {
  await page.goto('/')
  await page.locator('.bar[data-measure="0"] .chord').first().click() // F7
  const helper = page.getByLabel('Chord helper').first()
  const neck = helper.getByRole('img', { name: /F7 on the neck: arpeggio and Mixolydian scale/ })
  await expect(neck).toBeVisible()
  // F on every string from the open one to the 12th fret; both E strings, A, D, G and B have it once
  await expect(neck.locator('.neck-root')).toHaveCount(6)
  const lowF = neck.locator('.neck-root').last()
  const right = Number(await lowF.getAttribute('cx'))
  await helper.getByLabel('Left-handed').check()
  expect(Number(await lowF.getAttribute('cx'))).toBeGreaterThan(right)
  await helper.getByRole('button', { name: 'Keyboard' }).click()
  await expect(neck).toHaveCount(0)
})
