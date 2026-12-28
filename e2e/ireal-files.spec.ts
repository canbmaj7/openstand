import { readFileSync } from 'node:fs'
import { expect, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
})

test('tunes are sorted by tempo, and the tempo is shown', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 }) // all columns have room
  await page.getByRole('button', { name: 'Sort by Tempo' }).click()
  const shown = (await page.locator('.library-list .tune-bpm').allTextContents()).map(Number)
  expect(shown.length).toBeGreaterThan(5)
  expect(shown).toEqual([...shown].sort((a, b) => a - b))
})

test('a setlist is saved as an iReal Pro file, and a tune copied for the forum', async ({ page }) => {
  await page.getByText('Rhythm Changes (A section)', { exact: true }).click()
  await page.getByRole('button', { name: 'New setlist' }).click()
  await page.getByLabel('Setlist name').fill('Gig')
  await page.getByRole('button', { name: 'Create' }).click()
  await page.getByRole('button', { name: 'Add to setlist' }).click()
  await page.locator('.topbar').getByRole('button', { name: /Gig/ }).click()
  await page.locator('.library-menu').getByRole('button', { name: /Gig/ }).click()
  const saved = page.waitForEvent('download')
  await page.getByRole('button', { name: 'iReal Pro file' }).click()
  const file = await saved
  expect(file.suggestedFilename()).toBe('Gig.html')
  expect(readFileSync(await file.path(), 'utf8')).toContain('href="irealb://Rhythm')

  await page.getByRole('button', { name: 'Share', exact: true }).click()
  await page.getByRole('button', { name: /Copy for the iReal Pro forum/ }).click()
  await expect(page.getByText('Code copied')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^\[url=irealb:\/\/.*\]Rhythm Changes \(A section\)\[\/url\]$/)
})
