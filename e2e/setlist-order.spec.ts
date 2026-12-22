import { expect, test } from './fixtures'

test('a setlist is sorted and duplicated', async ({ page }) => {
  await page.goto('/')
  const menu = page.locator('.library-menu')
  await menu.getByRole('button', { name: 'New setlist' }).click()
  await page.getByPlaceholder('Setlist name').fill('Friday')
  await page.keyboard.press('Enter')
  for (const title of ['Pop Waltz (3/4)', 'Jazz Blues']) {
    await menu.getByRole('button', { name: /All tunes/ }).click()
    await page.getByText(title, { exact: true }).first().click()
    await menu.getByRole('button', { name: /^Friday/ }).click()
    await page.getByRole('button', { name: 'Add this tune' }).click()
  }
  const rows = page.locator('.setlist-row')
  await expect(rows.first()).toContainText('Pop Waltz')
  await page.getByLabel('Sort', { exact: true }).selectOption({ label: 'By title' })
  await expect(rows.first()).toContainText('Jazz Blues')

  await page.getByRole('button', { name: 'Duplicate' }).click()
  await expect(page.locator('.setlist-title')).toHaveText('Friday (copy)')
  await expect(rows).toHaveCount(2)
  await page.reload()
  await expect(menu.getByRole('button', { name: /^Friday/ })).toHaveCount(2)
})
