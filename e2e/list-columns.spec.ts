import { expect, testWithLibrary as test } from './fixtures'
import type { Locator, Page } from '@playwright/test'

test.use({ viewport: { width: 1600, height: 900 } })

const heads = (page: Page) => page.locator('.library-column button')
const width = async (l: Locator) => (await l.boundingBox())!.width

async function drag(page: Page, edge: Locator, by: number) {
  const box = (await edge.boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + Math.min(14, box.height / 2)]
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 5; i++) await page.mouse.move(x + (by * i) / 5, y)
  await page.mouse.up()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.library-list .tune').nth(20)).toBeVisible({ timeout: 30_000 })
})

test('columns come and go one by one as the list is made wider and narrower', async ({ page }) => {
  const edge = page.getByRole('separator', { name: 'Width of the tune list' })
  await drag(page, edge, 300)
  await expect(heads(page)).toHaveText([/^Title/, 'Composer', 'Style', 'Tempo', 'Key'])
  await drag(page, edge, -1000)
  await expect(heads(page)).toHaveText([/^Title/, 'Key'])
  await drag(page, edge, 110)
  await expect(heads(page)).toHaveText([/^Title/, 'Composer', 'Key'])
})

test('a column is dragged wider and narrower, fits what is in it with a double click, and stays so', async ({ page }) => {
  const composer = page.locator('.library-column[data-column="composer"]')
  const edge = page.getByRole('separator', { name: /^Width of Composer/ })
  const [before, list] = [await width(composer), await width(page.locator('.library-pane'))]
  await drag(page, edge, 60)
  await expect.poll(() => width(composer)).toBeCloseTo(before + 60, -1)
  expect(await width(page.locator('.library-pane'))).toBeCloseTo(list + 60, -1) // the list makes room for it

  await edge.dblclick()
  const cut = () => page.locator('.library-list .tune-meta').evaluateAll((cells) => cells.slice(0, 200).filter((c) => c.scrollWidth > c.clientWidth).length)
  await expect.poll(cut).toBe(0)
  const fits = await width(composer)
  await drag(page, edge, -80)
  await expect.poll(() => width(composer)).toBeCloseTo(fits - 80, -1)

  const kept = await width(composer)
  await page.reload()
  await expect.poll(() => width(composer).catch(() => 0), { timeout: 30_000 }).toBeCloseTo(kept, 0)
  await edge.focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => width(composer)).toBeCloseTo(kept + 12, 0)
})

test('the menu closes and opens with the list closed too, and has the trash with nothing in it', async ({ page }) => {
  await expect(page.locator('.library-menu').getByRole('button', { name: 'Trash' })).toBeVisible()
  await page.locator('.topbar').getByRole('button', { name: 'Tune list' }).click()
  const menu = page.locator('.library-menu')
  await expect(menu).toBeVisible()
  await page.locator('.topbar').getByRole('button', { name: 'Library menu' }).click()
  await expect(menu).toHaveCount(0)
  await page.locator('.topbar').getByRole('button', { name: 'Library menu' }).click()
  await expect(menu).toBeVisible()
})
