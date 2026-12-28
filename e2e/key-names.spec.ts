import { expect, testWithLibrary as test } from './fixtures'

test('a chord has one name on the sheet and in the chords window, in every key', async ({ page }) => {
  await page.goto('/')
  await page.locator('.list-search input').fill('Autumn Leaves')
  await page.locator('.library-list .tune').first().click()
  await expect(page.locator('.sheet-title')).toHaveText('Autumn Leaves')
  const key = page.locator('.stat-key-label select').first()
  await expect(key.locator('option').nth(1)).toHaveText('C#−') // Autumn Leaves is in minor
  for (const pc of ['1', '3', '8']) {
    await key.selectOption(pc)
    for (const i of [0, 3, 4]) {
      const chord = page.locator('.stage .chord[role="button"]').nth(i)
      const name = (await chord.locator('.sr-only').textContent())!.split(',')[0]
      expect(name).not.toMatch(/h7|\^/)
      await chord.click()
      await expect(page.locator('.chords-window').getByText(name, { exact: true }).first()).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.locator('.chords-window')).toHaveCount(0)
    }
  }
})
