import { expect, test } from './fixtures'

test('a right click on a tune adds it to the favorites and to a setlist, and Enter in the search opens the first match', async ({ page }) => {
  await page.goto('/')
  await page.locator('.topbar-search input').fill('pop waltz')
  const rows = page.locator('.library-list .tune')
  const title = 'Pop Waltz (3/4)'
  const row = rows.filter({ hasText: title })
  await row.click({ button: 'right' })
  const menu = page.getByRole('menu', { name: title })
  await expect(menu.getByRole('menuitem', { name: 'Open', exact: true })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(menu).toHaveCount(0)

  await row.click({ button: 'right' })
  await expect(menu.getByRole('menuitem', { name: 'Remove from favorites' })).toBeVisible()
  // The library's own tunes have nothing to delete
  await expect(menu.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0)
  await menu.getByRole('menuitem', { name: 'Add to a setlist' }).click()
  await expect(page.locator('.tune-menu .setlist-popover-form, .tune-menu .share-option').first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.tune-menu')).toHaveCount(0)

  const search = page.locator('.topbar-search input')
  await search.fill(title)
  await expect(rows.first().locator('.tune-title')).toHaveText(title)
  await search.press('Enter')
  await expect(rows.first()).toHaveAttribute('aria-current', 'true')
})
