import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from './fixtures'

const open = async (page: Page) => {
  await page.goto('/')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toBeVisible()
  await page.getByRole('button', { name: 'Share' }).click()
  await page.getByRole('button', { name: /Print or save as PDF/ }).click()
  return page.getByRole('dialog', { name: 'Print or save as PDF' })
}

test('the print dialog shows the page, and only the page is printed', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => void (document.body.dataset.printed = 'yes')
  })
  const dialog = await open(page)
  await expect(dialog.locator('.print-page')).toHaveCount(1)
  expect((await dialog.locator('.print-page .row').first().boundingBox())!.height).toBeGreaterThan(25) // drawn, not collapsed
  await dialog.getByLabel('Paper').selectOption('letter')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/print.png` })
  await dialog.getByRole('button', { name: 'Print', exact: true }).click()
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'yes')

  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.app')).toBeHidden()
  await expect(dialog).toBeHidden()
  const sheet = page.locator('.print-pages .sheet')
  await expect(sheet).toBeVisible()
  // On US Letter, without the browser adding a second page
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1')
  expect(pdf.match(/\/Type \/Page\b(?!s)/g)).toHaveLength(1)
  expect(pdf).toMatch(/\/MediaBox \[0 0 612 792\]/)
})

test('a PDF is made without the browser, the same on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Edit, share, view' }).click()
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  await page.getByRole('button', { name: /Print or save as PDF/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Print or save as PDF' })
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/print-phone.png` })
  const fonts: string[] = []
  page.on('request', (request) => request.url().endsWith('.woff2') && fonts.push(request.url()))
  const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Save PDF' }).click()])
  expect(download.suggestedFilename()).toMatch(/\.pdf$/)
  const path = await download.path()
  const pdf = await readFile(path)
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
  // The chord font and its signs are written into the pages
  expect(fonts.filter((url) => /PetalumaScript/.test(url))).toHaveLength(1)
  expect(fonts.filter((url) => /PetalumaText/.test(url))).toHaveLength(1)
  expect(pdf.length).toBeGreaterThan(60_000) // not an empty page
  // The title can be searched for
  const title = (await page.locator('.sheet-title').first().textContent())!
  expect(pdf.toString('latin1')).toContain(`<${[...title].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')}0020> Tj`)
  if (process.env.SHOTS) await download.saveAs(`${process.env.SHOTS}/chart.pdf`)
  await expect(dialog).toBeHidden()
})

test('a long tune is written smaller, and a very long one goes on to more pages without losing a row', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Blues in All Keys', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Share' }).click()
  await page.getByRole('button', { name: /Print or save as PDF/ }).click()
  const pages = page.locator('.print-pages .print-page')
  await expect.poll(() => pages.count()).toBeGreaterThan(1)
  const shown = await pages.evaluateAll((all) =>
    all.map((one) => {
      const box = one.getBoundingClientRect()
      return [...one.querySelectorAll<HTMLElement>('.row')]
        .map((row, i) => ({ i, row }))
        .filter(({ row }) => row.style.visibility !== 'hidden')
        .map(({ i, row }) => ({ i, inside: row.getBoundingClientRect().top >= box.top && row.getBoundingClientRect().bottom <= box.bottom }))
    }),
  )
  const rows = shown.flat()
  expect(rows.map((r) => r.i)).toEqual(rows.map((_, i) => i))
  expect(rows).toHaveLength(await pages.first().locator('.row').count())
  expect(rows.every((r) => r.inside)).toBe(true)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/print-long.png` })
})
