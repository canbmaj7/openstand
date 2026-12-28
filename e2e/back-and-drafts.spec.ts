import { expect, test } from './fixtures'

const start = '.start-page'

test.describe('on a wide screen', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('openstand:place')) sessionStorage.setItem('openstand:place', 'start')
    })
    await page.goto('/')
    await page.evaluate(() => sessionStorage.setItem('openstand:place', 'start'))
    await page.reload()
    await expect(page.locator(start)).toBeVisible()
  })

  test('the back button closes the window, then the tune, and stays on the site', async ({ page }) => {
    await page.locator('.start-open').first().click()
    await expect(page.locator('.sheet-title')).toBeVisible()
    await page.getByRole('button', { name: 'Settings', exact: true }).first().click()
    await expect(page.locator('dialog[open]')).toBeVisible()
    await page.goBack()
    await expect(page.locator('dialog[open]')).toHaveCount(0)
    await expect(page.locator('.sheet-title')).toBeVisible()
    await page.goBack()
    await expect(page.locator(start)).toBeVisible()
  })

  test('what was being written is there after the back button, and after a reload', async ({ page }) => {
    await page.getByRole('button', { name: 'New', exact: true }).click()
    await page.getByLabel('Title', { exact: true }).fill('Half done')
    await page.getByLabel('Chart as text').fill('Dm7 | Hz9 | Cmaj7')
    await expect(page.locator('.chord-unknown')).toContainText('Hz9') // shown as it was typed, not dropped
    await page.goBack()
    await expect(page.locator(start)).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: 'Continue the draft: Half done' }).click()
    await expect(page.getByLabel('Chart as text')).toHaveValue(/Dm7 \| Hz9 \| Cmaj7/)

    // Leaving asks in a window of its own, so a double click throws nothing away
    await page.getByRole('button', { name: 'Cancel' }).dblclick()
    await expect(page.locator('.editor')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await page.getByRole('button', { name: 'Discard' }).click()
    await expect(page.locator(start)).toBeVisible()
    await expect(page.getByText('Continue the draft')).toHaveCount(0)
  })

  test('undo takes back a word at a time, and gives back what was typed', async ({ page }) => {
    await page.getByRole('button', { name: 'New', exact: true }).click()
    const text = page.getByLabel('Chart as text')
    await text.click()
    await page.keyboard.type('Dm7 | G7  C6')
    await page.keyboard.press('Control+z')
    await expect(text).toHaveValue('Dm7 | G7  ')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(text).toHaveValue('Dm7 | ')
    await page.getByRole('button', { name: 'Redo' }).click()
    await expect(text).toHaveValue('Dm7 | G7  ')
  })

  test('a link that can not be read says so', async ({ page }) => {
    await page.goto('/#tune=broken')
    await expect(page.getByText("This link can't be read")).toBeVisible()
    await expect(page).not.toHaveURL(/#/)
  })
})
