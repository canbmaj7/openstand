import { expect, test } from './fixtures'

test('an empty search offers what was found before', async ({ page }) => {
  await page.goto('/')
  const search = page.getByRole('searchbox', { name: 'Search tunes' })
  await search.fill('rhythm')
  await page.locator('.library-list .tune').first().click()
  await search.fill('')
  await search.focus()
  await page.getByRole('button', { name: 'rhythm', exact: true }).click()
  await expect(search).toHaveValue('rhythm')
  await search.fill('')
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(page.locator('.recent-searches')).toHaveCount(0)
})

test('sounds that could not be downloaded come when the connection is back', async ({ page, context }) => {
  let cut = true
  await context.route('**/soundfonts/**', (route) => (cut ? route.abort('connectionreset') : route.continue()))
  await page.goto('/')
  await expect(page.getByText('The connection was lost.').first()).toBeVisible({ timeout: 20_000 })
  cut = false
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 30_000 })
})
