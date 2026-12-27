import { expect, test } from './fixtures'

test('a PDF and a picture stay with the tune and are read in place of the chart while the band plays', async ({ page, context }) => {
  const maker = await context.newPage()
  await maker.setContent('<h1>Page one</h1><h1 style="break-before:page">Page two</h1>')
  const pdf = await maker.pdf({ format: 'A4' })
  const png = await maker.screenshot()
  await maker.close()

  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto('/')
  const chart = page.locator('[aria-label$="chord chart"]').first()
  await expect(chart).toBeVisible()
  await page.locator('.panel-more summary').click()
  const input = page.getByLabel('Add PDF or photo').and(page.locator('input'))

  await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('x') })
  await expect(page.getByText('Choose a PDF or a picture')).toBeVisible()

  await input.setInputFiles({ name: 'tune.pdf', mimeType: 'application/pdf', buffer: pdf })
  await expect(page.locator('canvas.sheet-page')).toHaveCount(2)
  await expect(chart).toHaveCount(0)
  await input.setInputFiles({ name: 'page3.png', mimeType: 'image/png', buffer: png })
  await expect(page.locator('.sheet-page')).toHaveCount(3)
  // Something is drawn on the page
  expect(
    await page.locator('canvas.sheet-page').first().evaluate((c: HTMLCanvasElement) => {
      const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
      return data.some((v, i) => i % 4 === 0 && v < 80)
    }),
  ).toBe(true)

  const play = page.getByRole('button', { name: 'Play', exact: true })
  await expect(play).toBeEnabled({ timeout: 20_000 })
  await play.click()
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeEnabled()
  await expect(page.locator('.sheet-page')).toHaveCount(3)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()

  await page.reload()
  await expect(chart).toBeVisible()
  await page.getByRole('switch', { name: 'Show sheet music' }).click()
  await expect(page.locator('.sheet-page')).toHaveCount(3)
  await page.getByRole('button', { name: 'Remove', exact: true }).last().click()
  await page.getByRole('button', { name: 'Remove?' }).click()
  await expect(chart).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Show sheet music' })).toHaveCount(0)
  expect(errors).toEqual([])
})
