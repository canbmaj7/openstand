import { expect, test } from './fixtures'

test('silent bars, notes on a tune, and any tune from the list', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play', exact: true }).first()).toBeEnabled({ timeout: 30_000 })

  await page.locator('.tune-note').getByRole('button').click()
  await page.getByLabel('My notes').fill('Bridge in fourths')
  const title = await page.locator('.sheet-title').textContent()
  await page.getByRole('button', { name: 'Open any tune from this list' }).click()
  await expect(page.locator('.sheet-title')).not.toHaveText(title!)
  await expect(page.getByLabel('My notes')).toHaveCount(0) // that one has none
  await page.reload()
  await page.locator('.tune', { hasText: title! }).first().click()
  await expect(page.getByLabel('My notes')).toHaveValue('Bridge in fourths')

  await page.getByLabel('Silent bars').selectOption('2')
  await page.getByRole('group', { name: 'Speed up' }).getByRole('button', { name: 'More' }).click()
  const top = page.getByLabel('Up to')
  await top.fill('9999')
  await top.press('Enter')
  await expect(top).toHaveValue('360')
  await page.getByRole('button', { name: 'Play', exact: true }).first().click()
  await expect(page.locator('.readout-turn')).toHaveText('Keep the time', { timeout: 15_000 })
})

test('a reset can be taken back, the tempo can go down, and a link pasted in the search is imported', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play', exact: true }).first()).toBeEnabled({ timeout: 30_000 })
  await page.keyboard.press('ArrowUp') // tempo + 5
  const reset = page.getByRole('button', { name: "Reset to the tune's own tempo, key and repeats" })
  await reset.click()
  await page.getByRole('button', { name: 'Bring back what you had set' }).click()
  await expect(reset).toBeVisible()

  await page.getByRole('group', { name: 'Speed up' }).getByRole('button', { name: 'Less' }).click()
  await expect(page.getByRole('group', { name: 'Slow down' })).toContainText('−2')
  await expect(page.getByLabel('Down to')).toBeVisible()

  await page.getByRole('searchbox').first().focus()
  await page.evaluate(() => {
    const data = new DataTransfer()
    data.setData('text', `irealbook://${encodeURIComponent('Pasted Tune=Composer Some=Medium Swing=C=n=T44*A[C^7 |A-7 |D-7 |G7 Z')}`)
    document.activeElement!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  })
  await expect(page.locator('.sheet-title')).toHaveText('Pasted Tune')
})
