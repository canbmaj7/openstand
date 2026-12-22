import { expect, test } from './fixtures'

test('the chosen scale is written on a staff, in the clef the player reads', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await page.getByRole('button', { name: /^Chords/ }).first().click()
  const staff = page.locator('.scale-staff')
  await expect(staff.locator('.scale-staff-name')).toHaveText(['F', 'G', 'A', 'B♭', 'C', 'D', 'E♭', 'F'])
  await expect(staff.locator('.scale-staff-tone')).toHaveText(['F', 'A', 'C', 'E♭', 'F'])
  await expect(staff.locator('text').first()).toHaveText('\ue050')
  await page.locator('.scale-item', { hasText: 'Bebop' }).click()
  await expect(staff.locator('.scale-staff-name')).toHaveCount(9)

  await page.evaluate(() => localStorage.setItem('openstand:i-play', 'bass'))
  await page.reload()
  await page.getByRole('button', { name: /^Chords/ }).first().click()
  await expect(staff.locator('text').first()).toHaveText('\ue062')
})
