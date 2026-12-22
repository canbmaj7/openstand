import { expect, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /chord chart$/ }).or(page.locator('[aria-label$="chord chart"]')).first()).toBeVisible()
})

test('the column headings sort the list, a second click turns it round, and the order is kept', async ({ page }) => {
  const by = (name: string) => page.getByRole('button', { name: `Sort by ${name}` })
  const titles = page.locator('.library-list .tune-title')
  const keys = page.locator('.library-list .tune-key')
  await expect(by('Title')).toHaveAttribute('aria-pressed', 'true')

  // Style puts Aksak tunes first (different from Title order)
  await by('Style').click()
  await expect(titles.first()).toHaveText('Aksak 9/8 Vamp')

  // C major tunes first, then C minor, then D major before D minor
  await by('Key').click()
  await expect(titles.nth(0)).toHaveText('6/8 Ballad')
  await expect(keys.nth(0)).toHaveText('C')
  await expect(titles.nth(9)).toHaveText('ii–V–i Minor (Cycle of Fourths)')
  await expect(keys.nth(9)).toHaveText('C−')
  await expect(titles.nth(10)).toHaveText('Pop Waltz (3/4)')
  await expect(keys.nth(10)).toHaveText('D')
  await expect(titles.nth(11)).toHaveText('Afro 6/8 Minor')
  await expect(keys.nth(11)).toHaveText('D−')

  await page.reload()
  await expect(by('Key')).toHaveAttribute('aria-pressed', 'true')
  await expect(titles.nth(0)).toHaveText('6/8 Ballad')
  await by('Key').click()
  await expect(titles.last()).toHaveText('6/8 Ballad')
})
