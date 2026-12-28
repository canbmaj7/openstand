import { expect, test, writeBarByBar } from './fixtures'

test('a bar can be called Verse 2, on a wide screen and on a phone', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await writeBarByBar(page)
  await page.getByRole('button', { name: /^Bar 3\b/ }).click()
  await page.getByRole('combobox', { name: 'Section', exact: true }).selectOption('Verse')
  await page.getByRole('combobox', { name: 'No.', exact: true }).selectOption('2')
  await page.getByRole('button', { name: /^Bar 5\b/ }).click()
  await page.getByRole('combobox', { name: 'Section', exact: true }).selectOption('Pre-Chorus')
  await page.getByRole('button', { name: /^Save/ }).click()
  const mark = page.locator('[data-measure="2"] .mark-section')
  await expect(mark).toHaveText('Verse 2')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/wide.png` })
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(mark).toBeVisible()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/phone.png` })
})

test('a first visit plays before the full recordings are in, and they take over later', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  const asked: string[] = []
  await page.route(/soundfonts\/(?!opening)/, async (route) => {
    asked.push(route.request().url())
    await held
    await route.continue()
  })
  await page.goto('/')
  const play = page.getByRole('button', { name: 'Play', exact: true })
  await expect(play).toBeEnabled({ timeout: 20_000 })
  await play.click()
  await expect(page.locator('.chord-active, [aria-current]').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  await expect.poll(() => asked.length).toBeGreaterThan(0)
  release()
  await expect.poll(() => asked.length, { timeout: 20_000 }).toBeGreaterThan(8)
  await page.getByRole('button', { name: 'Stop' }).click()
  await play.click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
})

test('trading with the drummer says when the drummer plays', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 20_000 })
  await page.getByLabel('Trade', { exact: true }).selectOption('2')
  await page.getByLabel('Trade with', { exact: true }).selectOption('drums')
  // Once through there is no tune to play first: two bars of ours, then two of the drummer's
  const fewer = page.getByRole('button', { name: 'Fewer choruses' })
  while (await fewer.isEnabled()) await fewer.click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('.readout-turn')).toHaveText('Drum solo', { timeout: 20_000 })
})
