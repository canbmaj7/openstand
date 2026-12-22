import { expect, test } from './fixtures'

test('choosing an instrument sets the key to read in and takes the part out of the band', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('I play').selectOption('tenor')
  await expect(dialog.getByLabel('Reads in')).toHaveValue('Bb')
  await dialog.getByLabel('I play').selectOption('piano')
  await expect(dialog.getByLabel('Reads in')).toHaveValue('C')
  await expect(dialog.getByText('Tap tempo')).toBeVisible()
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toMatch(/comp\\*":true/)
})

test('a setlist link opens the whole setlist in another browser', async ({ page, browser }) => {
  await page.goto('/')
  await page.getByRole('tab', { name: 'Setlists' }).click()
  await page.getByRole('button', { name: 'New setlist' }).click()
  await page.getByLabel('Setlist name').fill('Friday')
  await page.getByRole('button', { name: 'Create' }).click()
  await page.getByRole('button', { name: /Friday/ }).click()
  await page.getByRole('button', { name: 'Add this tune' }).click()
  await page.getByRole('button', { name: 'Copy setlist link' }).click()
  await expect(page.getByText('Link copied')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  const title = await page.locator('.setlist-row .tune-title').first().textContent()

  const other = await browser.newContext()
  const friend = await other.newPage()
  for (let visit = 0; visit < 2; visit++) {
    await friend.goto('about:blank')
    await friend.goto(link)
    await expect(friend.locator('.setlist-title')).toHaveText('Friday')
    await expect(friend.locator('.setlist-row .tune-title')).toHaveText([title!])
  }
  await friend.getByRole('button', { name: 'Back to setlists' }).click()
  await expect(friend.locator('.library-count').first()).toHaveText('1')
  await other.close()
})
