import { expect, test } from './fixtures'

test('every row starts with its bar number, also after adding bars and next to a section', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('textbox', { name: 'Title' }).fill('Numbers')
  await page.getByRole('button', { name: 'Write the chords' }).click()
  await expect(page.locator('[data-measure]').first()).toBeVisible()
  const firsts = () =>
    page.evaluate(() => {
      const rows = new Map<number, HTMLElement>()
      for (const bar of document.querySelectorAll<HTMLElement>('[data-measure]')) {
        const y = Math.round(bar.getBoundingClientRect().top)
        if (!rows.has(y)) rows.set(y, bar)
      }
      return [...rows.values()].map((bar) => [Number(bar.dataset.measure) + 1, Number(bar.querySelector('.bar-number')?.textContent)])
    })
  const numbered = async () => {
    const rows = await firsts()
    expect(rows.length).toBeGreaterThan(1)
    for (const [bar, number] of rows) expect(number).toBe(bar)
  }
  await numbered()
  await page.getByRole('button', { name: /^Bar 5\b/ }).click()
  await page.getByRole('combobox', { name: 'Section', exact: true }).selectOption('Chorus')
  await numbered()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/numbers.png` })
})
