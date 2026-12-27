import { expect, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
})

test('create, add tunes, reorder, open, copy iReal link, persist, rename, and delete a setlist', async ({ page }) => {
  await page.getByRole('button', { name: 'New setlist' }).click()
  await page.getByLabel('Setlist name').fill('Friday Gig')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.locator('.library-menu').getByRole('button', { name: /Friday Gig/ })).toBeVisible()

  // Add two example tunes via the top bar menu
  await page.locator('.menu-item', { hasText: 'All tunes' }).click()
  await page.getByText('Rhythm Changes (A section)', { exact: true }).click()
  await page.getByRole('button', { name: 'Add to setlist' }).click()
  await page.locator('.topbar').getByRole('button', { name: /Friday Gig/ }).click()

  await page.getByText('Four-Chord Pop (I–V–vi–IV)', { exact: true }).click()
  await page.getByRole('button', { name: 'Add to setlist' }).click()
  await page.locator('.topbar').getByRole('button', { name: /Friday Gig/ }).click()

  // Open setlist, reorder, open a tune from it, and verify active highlighting + iReal link
  await page.locator('.library-menu').getByRole('button', { name: /Friday Gig/ }).click()

  const rows = page.locator('.setlist-row')
  await expect(rows).toHaveCount(2)
  await expect(rows.nth(0)).toContainText('Rhythm Changes (A section)')
  await expect(rows.nth(1)).toContainText('Four-Chord Pop (I–V–vi–IV)')

  await rows.nth(1).getByRole('button', { name: 'Move up' }).click()
  await expect(rows.nth(0)).toContainText('Four-Chord Pop (I–V–vi–IV)')
  await expect(rows.nth(1)).toContainText('Rhythm Changes (A section)')

  await rows.nth(1).locator('.setlist-tune').click()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Rhythm Changes/)
  await expect(rows.nth(1).locator('.setlist-tune')).toHaveAttribute('aria-current', 'true')
  await expect(page.locator('.readout')).toContainText('Friday Gig · 2/2')

  await page.getByRole('button', { name: 'Copy iReal Pro link' }).click()
  await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible()
  const ireal = await page.evaluate(() => navigator.clipboard.readText())
  expect(ireal).toMatch(/^irealb:\/\//)
  expect(decodeURIComponent(ireal)).toContain('===Friday Gig')

  // Reload and verify setlist and order persist
  await page.reload()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  await page.locator('.library-menu').getByRole('button', { name: /Friday Gig/ }).click()
  await expect(page.locator('.setlist-row').nth(0)).toContainText('Four-Chord Pop (I–V–vi–IV)')
  await expect(page.locator('.setlist-row').nth(1)).toContainText('Rhythm Changes (A section)')

  // Rename and delete with inline confirmation
  await page.getByRole('button', { name: 'Rename' }).click()
  await page.getByLabel('Rename setlist').fill('Saturday Gig')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Saturday Gig' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Delete?')).toBeVisible()
  await page.getByRole('button', { name: 'No', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Saturday Gig' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Yes' }).click()
  await expect(page.locator('.library-menu').getByText('Saturday Gig')).toHaveCount(0)

  await page.reload()
  await expect(page.locator('.library-menu').getByText('Saturday Gig')).toHaveCount(0)
})

test('play-through persists and advances to the next tune when the first finishes', async ({ page }) => {
  test.setTimeout(45_000)

  await page.getByText('Rhythm Changes (A section)', { exact: true }).click()
  await page.getByRole('button', { name: 'Add to setlist' }).click()
  await page.getByRole('button', { name: 'New setlist…' }).click()
  await page.getByLabel('New setlist name').fill('Quick Set')
  await page.getByRole('button', { name: 'Create & add' }).click()

  await page.getByText('Four-Chord Pop (I–V–vi–IV)', { exact: true }).click()
  await page.getByRole('button', { name: 'Add to setlist' }).click()
  await page.locator('.topbar').getByRole('button', { name: /Quick Set/ }).click()
  await page.locator('.library-menu').getByRole('button', { name: /Quick Set/ }).click()

  const playThrough = page.getByRole('button', { name: 'Play through' })
  await expect(playThrough).toHaveAttribute('aria-pressed', 'false')
  await playThrough.click()
  await expect(playThrough).toHaveAttribute('aria-pressed', 'true')

  // Reload to verify Play through state persists in localStorage
  await page.reload()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  await page.locator('.library-menu').getByRole('button', { name: /Quick Set/ }).click()
  await expect(page.getByRole('button', { name: 'Play through' })).toHaveAttribute('aria-pressed', 'true')

  // Open the first tune from the setlist, then speed up and shorten to 1 chorus without count-in
  await page.locator('.setlist-row').nth(0).locator('.setlist-tune').click()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Rhythm Changes/)

  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('dialog').getByLabel('Count-in', { exact: true }).selectOption('off')
  await page.keyboard.press('Escape')

  const fewer = page.getByRole('button', { name: 'Fewer choruses' })
  await fewer.click()
  await fewer.click()

  const faster = page.getByRole('button', { name: 'Faster' })
  for (let i = 0; i < 24; i++) {
    await faster.click()
  }

  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()

  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Four-Chord Pop/, {
    timeout: 25_000,
  })
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: 'Stop' }).click()
})

test('shuffle chip requires play-through, persists across reload, and updates readout', async ({ page }) => {
  await page.getByRole('button', { name: 'New setlist' }).click()
  await page.getByLabel('Setlist name').fill('Shuffle Set')
  await page.getByRole('button', { name: 'Create' }).click()
  await page.locator('.menu-item', { hasText: 'All tunes' }).click()
  await page.getByText('Rhythm Changes (A section)', { exact: true }).click()
  await page.getByRole('button', { name: 'Add to setlist' }).click()
  await page.locator('.topbar').getByRole('button', { name: /Shuffle Set/ }).click()
  await page.locator('.library-menu').getByRole('button', { name: /Shuffle Set/ }).click()

  const playThrough = page.getByRole('button', { name: 'Play through' })
  const shuffle = page.getByRole('button', { name: 'Shuffle', exact: true })
  await expect(shuffle).toBeDisabled()
  await expect(shuffle).toHaveAttribute('aria-pressed', 'false')

  await playThrough.click()
  await expect(shuffle).toBeEnabled()
  await shuffle.click()
  await expect(shuffle).toHaveAttribute('aria-pressed', 'true')

  await page.locator('.setlist-row').nth(0).locator('.setlist-tune').click()
  await expect(page.locator('.readout')).toContainText('Shuffle Set · 1/1 · shuffle')

  await page.reload()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  await page.locator('.library-menu').getByRole('button', { name: /Shuffle Set/ }).click()
  await expect(page.getByRole('button', { name: 'Play through' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Shuffle', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('setlist Repeat is remembered and shown in the readout', async ({ page }) => {
  await page.getByRole('button', { name: 'New setlist' }).click()
  await page.getByLabel('Setlist name').fill('Repeat Set')
  await page.getByRole('button', { name: 'Create' }).click()
  await page.locator('.menu-item', { hasText: 'All tunes' }).click()
  await page.getByText('Rhythm Changes (A section)', { exact: true }).click()
  await page.getByRole('button', { name: 'Add to setlist' }).click()
  await page.locator('.topbar').getByRole('button', { name: /Repeat Set/ }).click()
  await page.locator('.library-menu').getByRole('button', { name: /Repeat Set/ }).click()

  const repeat = page.getByRole('button', { name: 'Repeat', exact: true })
  await expect(repeat).toBeDisabled()
  await page.getByRole('button', { name: 'Play through' }).click()
  await repeat.click()
  await expect(repeat).toHaveAttribute('aria-pressed', 'true')

  await page.locator('.setlist-row').nth(0).locator('.setlist-tune').click()
  await expect(page.locator('.readout')).toContainText('Repeat Set · 1/1 · repeat')

  await page.reload()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  await page.locator('.library-menu').getByRole('button', { name: /Repeat Set/ }).click()
  await expect(page.getByRole('button', { name: 'Repeat', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('a setlist takes all the tunes of another one', async ({ page }) => {
  const create = async (name: string) => {
    await page.getByRole('button', { name: 'New setlist' }).click()
    await page.getByLabel('Setlist name').fill(name)
    await page.getByRole('button', { name: 'Create' }).click()
    await page.locator('.library-menu').getByRole('button', { name: new RegExp(name) }).click()
  }
  const picker = page.locator('.tune-picker')
  await create('First set')
  await page.getByRole('button', { name: 'Add tunes' }).first().click()
  await picker.getByRole('checkbox').nth(0).check()
  await picker.getByRole('checkbox').nth(1).check()
  await picker.getByRole('button', { name: 'Add 2' }).click()
  await expect(page.locator('.setlist-row')).toHaveCount(2)

  await create('Second set')
  await page.getByRole('button', { name: 'Add tunes' }).first().click()
  await picker.getByLabel('Show tunes from').selectOption({ label: 'First set (2)' })
  await expect(picker.getByRole('checkbox')).toHaveCount(2)
  await picker.getByRole('button', { name: 'Choose all 2' }).click()
  await picker.getByRole('button', { name: 'Add 2' }).click()
  await expect(page.locator('.setlist-row')).toHaveCount(2)
})
