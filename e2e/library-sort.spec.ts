import { expect, test } from './fixtures'

// All columns have room only in a wide list
test.use({ viewport: { width: 1920, height: 900 } })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /chord chart$/ }).or(page.locator('[aria-label$="chord chart"]')).first()).toBeVisible()
})

test('the column headings sort the list, a second click turns it round, and the order is kept', async ({ page }) => {
  const by = (name: string) => page.getByRole('button', { name: `Sort by ${name}` })
  const titles = page.locator('.library-list .tune-title')
  const keys = page.locator('.library-list .tune-key')
  await expect(by('Title')).toHaveAttribute('aria-pressed', 'true')

  // Style puts ballads first (different from Title order)
  await by('Style').click()
  await expect(titles.first()).toHaveText('Ballad Workout')

  // C major tunes first, then C minor, then D major before D minor
  await by('Key').click()
  await expect(titles.nth(0)).toHaveText('6/8 Ballad')
  await expect(keys.nth(0)).toHaveText('C')
  const order = await keys.allTextContents()
  const first = (key: string) => order.indexOf(key)
  expect(first('C−')).toBeGreaterThan(order.lastIndexOf('C'))
  expect(first('D')).toBeGreaterThan(order.lastIndexOf('C−'))
  expect(first('D−')).toBeGreaterThan(order.lastIndexOf('D'))

  await page.reload()
  await expect(by('Key')).toHaveAttribute('aria-pressed', 'true')
  await expect(titles.nth(0)).toHaveText('6/8 Ballad')
  await by('Key').click()
  await expect(titles.last()).toHaveText('6/8 Ballad')
})
