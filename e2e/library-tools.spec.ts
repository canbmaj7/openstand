import { expect, test } from './fixtures'

const song = (title: string) => `${title}=Can Writer==Medium Swing=C==1r34LbKcu7bB,7B4D9,XQyX,C|QyX6-F|QXy,9D|QyX,6-F`

test('a playlist shows its tunes before they come in', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Import', exact: true }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Import tunes' })
  await dialog.locator('textarea').fill(`irealb://${encodeURIComponent([song('First One'), song('Second One'), song('Third One'), 'Gig'].join('==='))}`)
  await dialog.getByRole('button', { name: 'Import', exact: true }).click()
  await expect(dialog.getByRole('checkbox')).toHaveCount(3)
  await dialog.getByRole('checkbox', { name: /Second One/ }).uncheck()
  await dialog.getByRole('button', { name: 'Import 2 tunes' }).click()
  await expect(dialog.getByRole('status')).toContainText('2')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('.sheet-title')).toHaveText('First One')
  await expect(page.locator('.tune', { hasText: 'Third One' })).toHaveCount(1)
  await expect(page.locator('.tune', { hasText: 'Second One' })).toHaveCount(0)
})

test('an edited tune can go back to what it was', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByRole('button', { name: 'Write the chords' }).click()
  await page.getByRole('button', { name: 'As text' }).click()
  const text = page.getByLabel('Chart as text')
  await text.fill('Dm7 | G7 | Cmaj7 | % |]')
  await page.getByRole('button', { name: 'Save to My tunes' }).click()

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(page.getByLabel('Earlier versions')).toHaveCount(0)
  await text.fill('Fm7 | Bb7 | Ebmaj7 | % |]')
  await page.locator('.editor-tune').getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.locator('[data-measure="0"] .sr-only').first()).toHaveText('F-7')

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByLabel('Earlier versions').selectOption({ index: 1 })
  await expect(page.locator('[data-measure="0"] .sr-only').first()).toHaveText('D-7')
  await expect(text).toHaveValue(/Dm7|D-7/)
  // It is a change like any other
  await page.locator('.editor').getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('[data-measure="0"] .sr-only').first()).toHaveText('F-7')
})

test('a setlist is put in order by dragging, copied as text and printed whole', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.addInitScript(() => {
    window.print = () => {
      document.body.dataset.printed = String(document.querySelectorAll('.print-pages .sheet').length)
    }
  })
  await page.goto('/')
  await page.locator('.library-menu').getByRole('button', { name: 'New setlist' }).click()
  await page.getByPlaceholder('Setlist name').fill('Friday')
  await page.keyboard.press('Enter')
  const setlist = page.locator('.library-menu').getByRole('button', { name: /Friday/ })
  for (const title of ['Jazz Blues', 'Rhythm Changes (A section)']) {
    await page.locator('.library-menu').getByRole('button', { name: /All tunes/ }).click()
    await page.getByText(title, { exact: true }).first().click()
    await setlist.click()
    await page.getByRole('button', { name: 'Add this tune' }).click()
  }
  const rows = page.locator('.setlist-row')
  await expect(rows).toHaveCount(2)
  await rows.nth(1).dragTo(rows.nth(0))
  await expect(rows.nth(0)).toContainText('Rhythm Changes')

  await page.getByRole('button', { name: 'Copy as text' }).click()
  await expect(page.getByRole('button', { name: 'Text copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Friday\n\n1\. Rhythm Changes.*\n2\. Jazz Blues.*F$/)

  await page.getByRole('button', { name: 'Print all' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Print', exact: true }).click()
  await expect(page.locator('body')).toHaveAttribute('data-printed', '2')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.print-pages .sheet').first()).toBeVisible()
  await expect(page.locator('.app')).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(page.locator('.print-pages')).toHaveCount(0)
})

test('an import says what is here already and takes only the rest', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Import', exact: true }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Import tunes' })
  const list = (...titles: string[]) => `irealb://${encodeURIComponent([...titles.map(song), 'Gig'].join('==='))}`
  await dialog.locator('textarea').fill(list('First One', 'Second One'))
  await dialog.getByRole('button', { name: 'Import', exact: true }).click()
  await dialog.getByRole('button', { name: 'Import 2 tunes' }).click()
  await expect(dialog.getByRole('status')).toContainText('2')
  await dialog.locator('textarea').fill(list('First One', 'Second One', 'Third One'))
  await dialog.getByRole('button', { name: 'Import', exact: true }).click()
  await expect(dialog.getByText('Already here')).toHaveCount(2)
  await dialog.getByRole('button', { name: 'Only new' }).click()
  await expect(dialog.getByRole('checkbox', { name: /Third One/ })).toBeChecked()
  await dialog.getByRole('button', { name: 'Import 1 tune' }).click()
  await expect(page.locator('.sheet-title')).toHaveText('Third One')
})
