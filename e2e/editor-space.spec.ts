import { expect, test, writeBarByBar } from './fixtures'

test('a row can be set apart, and a bar says its chords', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await writeBarByBar(page)
  await page.getByRole('button', { name: /^Bar 5: B.7$/ }).click()
  const row = page.locator('.row').nth(1)
  const before = (await row.boundingBox())!.y - (await page.locator('.row').first().boundingBox())!.y
  await page.getByLabel('Space above').selectOption({ label: 'Large' })
  await expect
    .poll(async () => (await row.boundingBox())!.y - (await page.locator('.row').first().boundingBox())!.y)
    .toBeGreaterThan(before + 40)
})
