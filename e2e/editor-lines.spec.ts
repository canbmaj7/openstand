import { expect, test, writeBarByBar } from './fixtures'

test('uneven lines can be laid out evenly', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await writeBarByBar(page)
  await page.getByRole('button', { name: /^Bar 5: B.7$/ }).click()
  const width = async (n: number) => Math.round((await page.locator('.sheet .bar').nth(n).boundingBox())!.width)
  await page.getByLabel('Bars per line').selectOption('8')
  const eight = await width(1)
  await page.getByLabel('Bars per line').selectOption('4')
  await expect.poll(() => width(1)).toBeGreaterThan(eight * 1.8)
  await expect(page.getByLabel('Bars per line')).toHaveValue('4')
  await expect(page.locator('.row').first().locator('.bar')).toHaveCount(4)
  // Five and six don't divide the row, and still reach its right edge
  for (const n of [5, 6]) {
    await page.getByLabel('Bars per line').selectOption(String(n))
    const row = page.locator('.sheet .row').first()
    await expect(row.locator('.bar')).toHaveCount(n)
    await expect(page.getByLabel('Bars per line')).toHaveValue(String(n))
    const [line, last] = [(await row.boundingBox())!, (await row.locator('.bar').last().boundingBox())!]
    expect(Math.abs(line.x + line.width - last.x - last.width)).toBeLessThan(6)
  }
})
