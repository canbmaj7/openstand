import { expect, test } from './fixtures'

test('a practice link opens the tune with the tempo and loop it was sent with', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  await page.getByRole('button', { name: /^Chords/ }).click()
  const helper = page.getByLabel('Chord helper')
  await helper.getByRole('button', { name: 'This tune' }).click()
  await helper.locator('.chords-two-five').first().click()
  await page.keyboard.press('Escape')
  await page.keyboard.press('ArrowUp')
  const readout = await page.locator('.readout').first().textContent()
  const bpm = await page.getByRole('slider', { name: 'Tempo' }).first().inputValue()

  await page.getByRole('button', { name: 'Share' }).click()
  await page.getByRole('button', { name: /Copy practice link/ }).click()
  await expect(page.getByText('Link copied')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain('session=')

  const other = await context.newPage()
  await other.goto(link)
  await expect(other.locator('.readout').first()).toHaveText(readout!)
  await expect(other.getByRole('slider', { name: 'Tempo' }).first()).toHaveValue(bpm)
  await expect(other.locator('.bar-in-range').first()).toBeVisible()
})

test('a search without a match offers the iReal Pro forum', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox').first().fill('qzxv tune')
  await expect(page.getByRole('link', { name: 'Look for it on the iReal Pro forum' })).toHaveAttribute('href', /q=qzxv%20tune/)
})
