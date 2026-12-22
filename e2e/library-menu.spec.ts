import { expect, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
})

const menu = (page: import('@playwright/test').Page, name: string) => page.locator('.menu-item', { hasText: name })

test('recently opened tunes are listed, the latest first', async ({ page }) => {
  await page.locator('.tune', { hasText: 'Aksak 9/8 Vamp' }).click()
  await page.locator('.tune', { hasText: 'Pop Waltz' }).click()
  await page.reload()
  await menu(page, 'Recently opened').click()
  await expect(page.locator('.tune .tune-title').nth(0)).toHaveText('Pop Waltz (3/4)')
  await expect(page.locator('.tune .tune-title').nth(1)).toHaveText('Aksak 9/8 Vamp')
})

test('a deleted tune waits in the trash and can be put back', async ({ page }) => {
  await page.getByRole('button', { name: 'New', exact: true }).click()
  await page.getByLabel('Title', { exact: true }).fill('Throwaway')
  await page.getByRole('button', { name: 'Write the chords' }).click()
  await page.getByRole('button', { name: /^Save/ }).first().click()
  await menu(page, 'My tunes').first().click()
  await expect(page.locator('.tune .tune-title')).toHaveText(['Throwaway'])

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByRole('button', { name: 'Delete tune', exact: true }).click()
  await page.getByRole('button', { name: 'Delete tune?' }).click()
  await expect(page.locator('.tune .tune-title')).toHaveCount(0)

  await menu(page, 'Trash').click()
  await page.getByRole('button', { name: 'Restore Throwaway' }).click()
  await expect(page.getByText('The trash is empty.')).toBeVisible()
  await menu(page, 'My tunes').first().click()
  await expect(page.locator('.tune .tune-title')).toHaveText(['Throwaway'])
})

test('a tune is dragged onto a setlist, and the menu can be put away', async ({ page }) => {
  await menu(page, 'New setlist').click()
  await page.getByLabel('Setlist name').fill('Friday')
  await page.keyboard.press('Enter')
  await menu(page, 'All tunes').click()
  await page.locator('.tune', { hasText: 'Pop Waltz' }).dragTo(menu(page, 'Friday'))
  await expect(menu(page, 'Friday').locator('.menu-count')).toHaveText('1')

  await page.getByRole('button', { name: 'Library menu' }).click()
  await expect(page.locator('.library-menu')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.library-list .tune').first()).toBeVisible()
  await expect(page.locator('.library-menu')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Import', exact: true })).toBeVisible()
})

test('on a smaller screen the menu opens over the list and closes after a choice', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(page.locator('.library-menu')).toHaveCount(0)
  await page.getByRole('button', { name: 'Library menu' }).click()
  await menu(page, 'Exercises').click()
  await expect(page.locator('.library-menu')).toHaveCount(0)
  await expect(page.locator('.library-title')).toHaveText('Exercises')
})

test('the tune list scrolls by itself', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 500 })
  const list = page.locator('.library-scroll')
  await list.hover()
  await page.mouse.wheel(0, 300)
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await expect(page.getByRole('button', { name: 'Sort by Title' })).toBeInViewport()
})
