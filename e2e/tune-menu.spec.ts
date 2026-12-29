import { expect, test } from './fixtures'

test('a right click on a tune adds it to the favorites and to a setlist, and Enter in the search opens the first match', async ({ page }) => {
  await page.goto('/')
  await page.locator('.list-search input').fill('pop waltz')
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

  const search = page.locator('.list-search input')
  await search.fill(title)
  await expect(rows.first().locator('.tune-title')).toHaveText(title)
  await search.press('Enter')
  await expect(rows.first()).toHaveAttribute('aria-current', 'true')
})

test('a tune is marked as known and duplicated from the menu above its chart, and B makes it a favorite', async ({ page }) => {
  await page.goto('/')
  const title = (await page.locator('.library-list .tune[aria-current] .tune-title').textContent())!.trim()
  const dots = page.locator('.topbar').getByRole('button', { name: 'Tune actions' })
  await dots.click()
  await page.getByRole('menuitem', { name: 'I know this tune' }).click()
  await expect(page.locator('.library-list .tune[aria-current]').getByRole('img', { name: 'Tunes I know' })).toBeVisible()
  await page.locator('.menu-item', { hasText: 'Tunes I know' }).click()
  await expect(page.locator('.library-list .tune')).toHaveCount(1)

  await page.keyboard.press('b')
  await expect(page.locator('.topbar').getByRole('button', { name: 'Favorite', exact: true })).toHaveAttribute('aria-pressed', 'true')

  await dots.click()
  await page.getByRole('menuitem', { name: 'Duplicate' }).click()
  await page.locator('.menu-item', { hasText: 'My tunes' }).click()
  await expect(page.locator('.library-list .tune[aria-current] .tune-title')).toContainText(`${title} (copy)`)

  // The dots at the row have the same menu; a tune of one's own can be deleted from it
  await page.locator('.library-list > li').hover()
  await page.locator('.library-list > li').getByRole('button', { name: 'Tune actions' }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await expect(page.locator('.library-list .tune')).toHaveCount(0)
})

test('several tunes are selected with the mouse and the keyboard, and go to a setlist together', async ({ page }) => {
  await page.goto('/')
  const rows = page.locator('.library-list .tune')
  const bar = page.getByRole('toolbar', { name: 'Selected tunes' })
  const open = await page.locator('.library-list .tune[aria-current]').textContent()
  await rows.nth(1).click({ modifiers: ['Control'] })
  await rows.nth(3).click({ modifiers: ['Shift'] })
  await expect(bar).toContainText('3 selected')
  await rows.nth(2).click({ modifiers: ['Control'] })
  await expect(bar).toContainText('2 selected')
  expect(await page.locator('.library-list .tune[aria-current]').textContent()).toBe(open)

  await bar.getByRole('button', { name: 'Add to a setlist' }).click()
  await page.locator('.tune-menu .share-option').last().click()
  await page.locator('.tune-menu input').fill('Tonight')
  await page.keyboard.press('Enter')
  await expect(page.locator('.menu-item', { hasText: 'Tonight' }).locator('.menu-count')).toHaveText('2')

  // Escape lets go of them and leaves the tune open
  await rows.nth(1).focus()
  await page.keyboard.press('Escape')
  await expect(bar).toHaveCount(0)
  await expect(page.locator('.topbar')).toBeVisible()

  await rows.nth(0).click()
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.press('Shift+ArrowDown')
  await expect(bar).toContainText('3 selected')
  await rows.nth(0).dragTo(page.locator('.menu-item', { hasText: 'Favorites' }))
  await expect(page.locator('.menu-item', { hasText: 'Favorites' }).locator('.menu-count')).toHaveText('3')
  await rows.nth(1).click()
  await expect(bar).toHaveCount(0)
})

test('on a phone the selection begins from a menu, and a tap adds to it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Back to the library' }).or(page.locator('.phone-topbar-btn')).first().click()
  const rows = page.locator('.library-list > li')
  await rows.nth(0).getByRole('button', { name: 'Tune actions' }).click()
  await page.getByRole('menuitem', { name: 'Select several' }).click()
  await rows.nth(1).locator('.tune').click()
  const bar = page.getByRole('toolbar', { name: 'Selected tunes' })
  await expect(bar).toContainText('2 selected')
  await bar.getByRole('button', { name: 'Actions for the selected tunes' }).click()
  await page.getByRole('menuitem', { name: 'I know this tune' }).click()
  await expect(rows.nth(1).getByRole('img', { name: 'Tunes I know' })).toBeVisible()
  await bar.getByRole('button', { name: 'Clear the selection' }).click()
  await expect(bar).toHaveCount(0)
})
