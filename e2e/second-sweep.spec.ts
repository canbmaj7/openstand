import { expect, test } from './fixtures'

test('a hidden bar is shown when it is tapped', async ({ page }) => {
  await page.goto('/')
  const panel = page.locator('.play-panel')
  await expect(panel.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 20_000 })
  await panel.getByLabel('Hide chords').selectOption({ label: 'All' })
  await panel.getByRole('button', { name: 'Play', exact: true }).click()
  const bar = page.locator('[data-measure="6"]')
  await expect(bar.locator('.chord-hidden')).toHaveCount(1)
  await page.getByRole('button', { name: 'Show the chords of bar 7' }).click()
  await expect(bar.locator('.chord-hidden')).toHaveCount(0)
  await expect(page.locator('[data-measure="7"] .chord-hidden').first()).toBeVisible()
})

test('the arrow keys go from the search to the tunes and back', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await page.keyboard.press('/')
  await page.keyboard.type('waltz')
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('.tune').first()).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('.topbar-search input')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  const found = await page.locator('.tune .tune-title').first().textContent()
  await page.keyboard.press('Enter')
  await expect(page.locator('.sheet-title')).toHaveText(found!)
})

test('the browser offers to install the app from Settings', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.sheet .bar').first()).toBeVisible()
  await page.keyboard.press('?')
  await expect(page.getByText('Install OpenStand')).toHaveCount(0)
  await page.evaluate(() => {
    const offer = new Event('beforeinstallprompt', { cancelable: true })
    window.dispatchEvent(Object.assign(offer, { prompt: async () => void (document.body.dataset.asked = 'yes') }))
  })
  await page.getByRole('button', { name: 'Install', exact: true }).click()
  await expect(page.locator('body')).toHaveAttribute('data-asked', 'yes')
  await expect(page.getByText('Install OpenStand')).toHaveCount(0)
})
