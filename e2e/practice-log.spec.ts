import { expect, test } from './fixtures'

test('playing a tune puts it in the practice log, and Continue opens it again', async ({ page }) => {
  await page.goto('/')
  const tabs = page.getByRole('tablist', { name: 'Library' })
  await tabs.getByRole('tab', { name: 'Practice' }).click()
  await expect(page.getByText('Tunes you play with the band show up here')).toBeVisible()

  await tabs.getByRole('tab', { name: 'Tunes' }).click()
  await page.locator('.library-list .tune', { hasText: 'Jazz Blues' }).first().click()
  const title = await page.locator('.sheet-title').textContent()
  const play = page.getByRole('button', { name: 'Play', exact: true })
  await expect(play).toBeEnabled({ timeout: 20_000 })
  await play.click()
  await page.waitForTimeout(11_500) // shorter than ten seconds isn't practice
  await page.getByRole('button', { name: 'Stop', exact: true }).click()

  await page.locator('.library-list .tune', { hasText: 'Aksak 9/8 Vamp' }).click()
  await page.reload()
  await tabs.getByRole('tab', { name: 'Practice' }).click()
  await expect(page.locator('.practice-log .tune')).toHaveCount(1)
  await expect(page.locator('.practice-log .tune')).toContainText('Today')
  await page.getByRole('button', { name: /^Continue/ }).click()
  await expect(page.locator('.sheet-title')).toHaveText(title!)
})
