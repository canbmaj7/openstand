import { expect, testWithLibrary as test } from './fixtures'
import type { Page } from '@playwright/test'

// Holds the guitar of a bossa back, as a slow connection would
async function holdGuitar(page: Page) {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  const asked: string[] = []
  await page.route('**/soundfonts/**', async (route) => {
    const name = /soundfonts\/([\w-]+)/.exec(route.request().url())![1]
    asked.push(name)
    if (name === 'nylon-guitar') await held
    if (!page.isClosed()) await route.continue()
  })
  return { release, asked }
}

const openBossa = async (page: Page) => {
  await page.locator('.list-search input').fill('Blue Bossa')
  await page.locator('.library-list .tune', { hasText: 'Blue Bossa' }).first().click()
  await expect(page.locator('.sheet-title')).toHaveText('Blue Bossa')
}

test('a tune waits for its own instruments, which come first, and then starts by itself', async ({ page }) => {
  const { release, asked } = await holdGuitar(page)
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 20_000 })
  await openBossa(page)
  const panel = page.locator('.play-panel')
  const wait = panel.getByRole('button', { name: 'Loading sounds' })
  await expect(wait).toBeVisible()
  await expect.poll(() => asked).toContain('nylon-guitar')
  await wait.click()
  await expect(panel.locator('.readout')).toContainText('Starts when its sounds are in')
  await page.waitForTimeout(1500)
  await expect(page.locator('.bar-highlight')).toHaveCount(0)
  expect(asked).not.toContain('ensemble') // the others wait too

  release()
  await expect(page.locator('.bar-highlight')).toBeVisible({ timeout: 20_000 })
  await expect(panel.getByRole('button', { name: 'Pause' })).toBeVisible()
})

test('pressed again, or with another tune opened, the band does not start', async ({ page }) => {
  const { release } = await holdGuitar(page)
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 20_000 })
  await openBossa(page)
  const panel = page.locator('.play-panel')
  const wait = panel.getByRole('button', { name: 'Loading sounds' })
  await wait.click()
  await expect(wait).toHaveAttribute('aria-pressed', 'true')
  await wait.click()
  await expect(wait).toHaveAttribute('aria-pressed', 'false')
  await wait.click()
  await page.locator('.list-search input').fill('Now\'s The Time')
  await page.locator('.library-list .tune', { hasText: "Now's The Time" }).first().click()
  await expect(panel.getByRole('button', { name: 'Play', exact: true })).toBeVisible() // a swing trio is here already
  release()
  await page.waitForTimeout(1200)
  await expect(page.locator('.bar-highlight')).toHaveCount(0)
})

test('pressed before anything is in, play starts the band by itself', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/soundfonts/**', async (route) => {
    await held
    if (!page.isClosed()) await route.continue()
  })
  await page.goto('/')
  await page.locator('.play-panel').getByRole('button', { name: 'Loading sounds' }).click()
  release()
  await expect(page.locator('.bar-highlight')).toBeVisible({ timeout: 25_000 })
})
