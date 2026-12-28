import { expect, test, writeBarByBar } from './fixtures'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
})

test('a new blues comes with chords in the chosen key, plays before it is saved, and can be copied', async ({ page }) => {
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await expect(page.getByLabel('Title', { exact: true })).toBeFocused()
  await page.keyboard.type('Kitchen Blues')
  await page.locator('.editor-more > summary').click()
  await page.getByLabel('Key', { exact: true }).selectOption({ label: 'Bb' })
  await page.getByRole('button', { name: 'Jazz blues' }).click()
  await expect(page.locator('.bar[data-measure]')).toHaveCount(12)
  await expect(page.locator('[data-measure="0"] .sr-only').first()).toHaveText('Bb7')

  const listen = page.getByRole('button', { name: 'Listen' })
  await expect(listen).toBeEnabled({ timeout: 20_000 })
  await listen.click()
  await page.locator('.editor').getByRole('button', { name: 'Stop' }).click()
  await page.getByRole('button', { name: 'Save to My tunes' }).click()
  await expect(page.locator('.sheet-title')).toHaveText('Kitchen Blues')

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await writeBarByBar(page)
  await page.getByRole('button', { name: 'Save as a copy' }).click()
  await page.locator('.menu-item', { hasText: 'My tunes' }).first().click()
  await expect(page.locator('.tune .tune-title')).toHaveText(['Kitchen Blues', 'Kitchen Blues (copy)'])
})

test('a chart written as text shows on the sheet as it is typed', async ({ page }) => {
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await writeBarByBar(page)
  const text = page.getByLabel('Chart as text')
  await text.fill('[A] 3/4 Dm7 | G7 | Cmaj7 | % |]')
  await expect(page.locator('.bar[data-measure]')).toHaveCount(4)
  await expect(page.locator('[data-measure="3"] .sr-only').first()).toHaveText(/C/)

  // A chord no one can read is explained, and stays on the sheet as it was typed
  await text.fill('[A] 3/4 Dm7 | Hm7 |]')
  await expect(page.getByText("Line 1: Can't read \"Hm7\"")).toBeVisible()
  await expect(page.locator('[data-measure="1"] .chord-unknown')).toContainText('Hm7')
  // What can't be put in the chart at all can't be saved either
  await text.fill('[A] 3/4 Dm7 | G7:9 |]')
  await expect(page.getByRole('button', { name: 'Save to My tunes' })).toBeDisabled()

  // A bar clicked on the sheet takes the cursor to its text
  await text.fill('Dm7 | G7 |\nCmaj7 | A7 |]')
  await page.locator('[data-measure="2"]').click()
  expect(await text.evaluate((el: HTMLTextAreaElement) => el.value.slice(0, el.selectionStart))).toMatch(/Cmaj7$/)

  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Discard' }).click()
  await expect(page.locator('.editor')).toHaveCount(0)
})

test('the keypad types chords bar by bar', async ({ page }) => {
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await writeBarByBar(page)
  const keypad = page.getByRole('group', { name: 'Chord keypad' })
  const tap = (name: string) => keypad.getByRole('button', { name, exact: true }).click()
  for (const key of ['E', 'Flat', 'maj7', 'C', '7', 'Next bar']) await tap(key)
  await tap('Repeat the bar before')
  await expect(page.getByLabel('Chords in bar 2')).toHaveValue('Ebmaj7 C7')
  await tap('Erase')
  await expect(page.getByLabel('Chords in bar 2')).toHaveValue('Ebmaj7 C')

  // The chord at the cursor: longer, small, and with another one above it
  const bar = page.getByLabel('Chords in bar 2')
  for (const key of ['7', 'This chord a beat shorter', 'Small, as a passing chord']) await tap(key)
  await expect(bar).toHaveValue('Ebmaj7:3 ~C7:1')
  await expect(page.locator('[data-measure="1"] .chord-small')).toHaveCount(1)
  await tap('Small, as a passing chord')
  await tap('This chord a beat longer')
  for (const key of ['Another chord above this one', 'G', 'Flat', '7', 'Another chord above this one']) await tap(key)
  await expect(bar).toHaveValue('Ebmaj7 C7(Gb7)')
  await expect(page.locator('.editor-input-error')).toHaveCount(0)
})

test('two tunes begun from the same form are kept apart', async ({ page }) => {
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'New', exact: true }).click()
    await writeBarByBar(page)
    await page.getByRole('button', { name: 'Save to My tunes' }).click()
    await expect(page.locator('.editor')).toHaveCount(0)
  }
  await page.locator('.menu-item', { hasText: 'My tunes' }).first().click()
  await expect(page.locator('.tune .tune-title')).toHaveText(['Untitled', 'Untitled'])
})

test('a tune is written with one tap for a bar', async ({ page }) => {
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await expect(page.locator('.library')).toBeHidden()
  const keypad = page.getByRole('group', { name: 'Chord keypad' })
  await expect(keypad.getByLabel('One chord a bar')).toBeChecked()
  for (const chord of ['Dm7', 'G7', 'Cmaj7']) await keypad.getByRole('button', { name: `Write ${chord}`, exact: true }).click()
  await expect(page.getByLabel('Chart as text')).toHaveValue('Dm7 | G7 | Cmaj7 | ')
  await expect(page.locator('[data-measure="2"] .sr-only').first()).toHaveText(/^C/)

  // Another key takes its own chords along, and a chord from outside it is offered again
  await page.keyboard.type('Ab7')
  await expect(keypad.getByRole('group', { name: 'In the tune' }).getByRole('button')).toHaveText(['Ab7'])
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(keypad.getByRole('group', { name: 'In the tune' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Save to My tunes' }).click()
  await expect(page.locator('.sheet-title')).toHaveText('Untitled')
  await expect(page.locator('.library')).toBeVisible()
})
