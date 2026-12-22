import { expect, test } from './fixtures'

test('a style with a second instrument has it in the mixer, a jazz band does not', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  const mixer = page.locator('.panel-mixer')
  await expect(mixer.getByLabel('Organ volume')).toHaveCount(0)
  await page.locator('label.control', { has: page.locator('.label', { hasText: /^Style$/ }) }).locator('select').selectOption('reggae')
  await expect(mixer.getByLabel('Organ volume')).toHaveValue('70')
  await expect(mixer.getByLabel('Guitar volume')).toHaveCount(1)
})

test('chord tones are spelled after their root', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await page.locator('.sheet .chord').first().click()
  await expect(page.locator('.chords-tones')).toHaveText('F A C Eb')
})
