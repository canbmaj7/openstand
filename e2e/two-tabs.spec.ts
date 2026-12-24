import { expect, test } from './fixtures'

test('two open tabs keep each other\'s favorites, settings and setlists', async ({ page, context }) => {
  await page.goto('/')
  const other = await context.newPage()
  await other.goto('/')
  await expect(other.locator('.tune').first()).toBeVisible()

  // A favorite in each: neither is lost
  await page.locator('.library-menu').getByRole('button', { name: /All tunes/ }).click()
  await page.getByText('6/8 Ballad', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Favorite', exact: true }).click()
  await expect(other.locator('.library-menu').getByRole('button', { name: /Favorites/ })).toContainText('1')
  await other.getByText('Autumn Leaves', { exact: true }).first().click()
  await other.getByRole('button', { name: 'Favorite', exact: true }).click()
  await expect(page.locator('.library-menu').getByRole('button', { name: /Favorites/ })).toContainText('2')

  // A setlist made in one is there in the other
  await page.locator('.library-menu').getByRole('button', { name: 'New setlist' }).click()
  await page.getByPlaceholder('Setlist name').fill('Friday')
  await page.keyboard.press('Enter')
  await expect(other.locator('.library-menu').getByRole('button', { name: /Friday/ })).toBeVisible()

  // The key of one tune and the key of another
  const saved = () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('openstand:tune-settings') ?? '{}') as Record<string, { transpose?: number }>).filter((s) => s.transpose).length)
  await page.getByRole('button', { name: 'Transpose up' }).first().click()
  await expect.poll(saved).toBe(1)
  await other.getByRole('button', { name: 'Transpose up' }).first().click()
  await expect.poll(saved).toBe(2)
})
