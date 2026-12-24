import { expect, test } from './fixtures'

test('several tunes go into a setlist at once, in the order they were ticked', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  await page.getByRole('button', { name: 'New setlist' }).click()
  await page.getByLabel('Setlist name').fill('Friday')
  await page.getByRole('button', { name: 'Create' }).click()
  await page.locator('.library-menu').getByRole('button', { name: /Friday/ }).click()
  await page.getByRole('button', { name: 'Add tunes…' }).click()

  const dialog = page.getByRole('dialog', { name: 'Add tunes to Friday' })
  await expect(dialog.getByRole('button', { name: 'Add tunes…' })).toBeDisabled()
  const search = dialog.getByRole('searchbox')
  await search.fill('rhythm changes')
  await search.press('Enter') // searching never closes it
  await dialog.getByRole('checkbox', { name: /Rhythm Changes/ }).first().check()
  await search.fill('jazz blues')
  await dialog.getByRole('checkbox', { name: /^Jazz Blues/ }).first().check()
  await search.fill('')
  await dialog.getByRole('button', { name: 'Add 2' }).click()

  await expect(dialog).toBeHidden()
  const rows = page.locator('.setlist-row')
  await expect(rows).toHaveCount(2)
  await expect(rows.nth(0)).toContainText('Rhythm Changes')
  await expect(rows.nth(1)).toContainText('Jazz Blues')

  // What is in the setlist cannot be added again
  await page.getByRole('button', { name: 'Add tunes…' }).click()
  await dialog.getByRole('searchbox').fill('jazz blues')
  await expect(dialog.getByRole('checkbox', { name: /^Jazz Blues/ }).first()).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('the picker fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/')
  await page.locator('.phone-nav').getByRole('button', { name: 'Setlists' }).click()
  await page.getByRole('button', { name: 'New setlist' }).click()
  await page.getByLabel('Setlist name').fill('Friday')
  await page.getByRole('button', { name: 'Create' }).click()
  await page.getByRole('button', { name: /Friday/ }).first().click()
  await page.getByRole('button', { name: 'Add tunes…' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add tunes to Friday' })
  await dialog.getByRole('checkbox', { name: /Autumn Leaves/ }).first().check()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/picker-phone.png` })
  await dialog.getByRole('button', { name: 'Add 1' }).click()
  await expect(page.locator('.setlist-row')).toHaveCount(1)
})

test('on the Home Screen a file goes to the share sheet, with one more tap when the first came too late', async ({ page }) => {
  await page.addInitScript(() => {
    const shared: string[] = []
    let late = true
    Object.assign(window, { __shared: shared })
    const real = window.matchMedia.bind(window)
    window.matchMedia = (query) => (query === '(pointer: coarse)' ? ({ ...real(query), matches: true }) as MediaQueryList : real(query))
    Object.defineProperty(navigator, 'standalone', { value: true })
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', {
      value: async ({ files }: { files: File[] }) => {
        if (late) {
          late = false
          throw new DOMException('too late', 'NotAllowedError')
        }
        shared.push(files[0].name)
      },
    })
  })
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  await page.getByRole('button', { name: 'Share' }).click()
  await page.getByRole('button', { name: /Download MIDI/ }).click()
  const ready = page.getByRole('status').filter({ hasText: 'is ready' })
  await expect(ready).toBeVisible()
  await ready.getByRole('button', { name: 'Save' }).click()
  await expect(ready).toBeHidden()
  expect(await page.evaluate(() => (window as unknown as { __shared: string[] }).__shared[0])).toMatch(/\.mid$/)
})
