import { readFile } from 'node:fs/promises'
import { deflateRawSync } from 'node:zlib'
import { expect, test, type Download } from './fixtures'

async function downloadText(download: Download): Promise<string> {
  const path = await download.path()
  if (!path) throw new Error('Download path unavailable')
  return readFile(path, 'utf8')
}

async function downloadBytes(download: Download): Promise<Buffer> {
  const path = await download.path()
  if (!path) throw new Error('Download path unavailable')
  return readFile(path)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /chord chart$/ }).or(page.locator('[aria-label$="chord chart"]')).first()).toBeVisible()
})

test('downloads MIDI starting with MThd', async ({ page }) => {
  await page.getByRole('button', { name: 'Share' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Download MIDI/ }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/\.mid$/)
  const bytes = await downloadBytes(download)
  expect(bytes.subarray(0, 4).toString('ascii')).toBe('MThd')
})

test('downloads ChordPro grid with title and start_of_grid', async ({ page }) => {
  await page.getByRole('button', { name: 'Share' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Download ChordPro/ }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/\.cho$/)
  const text = await downloadText(download)
  expect(text).toContain('{title:')
  expect(text).toContain('{start_of_grid')
})

test('downloads MusicXML with score-partwise', async ({ page }) => {
  await page.getByRole('button', { name: 'Share' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Download MusicXML/ }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/\.musicxml$/)
  const text = await downloadText(download)
  expect(text).toContain('<score-partwise')

  // The same file comes back in through Import, with the same chords
  const firstChord = await page.locator('[data-measure="0"] .chord .sr-only').first().textContent()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Import tunes' })
  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'Copy.musicxml',
    mimeType: 'application/vnd.recordare.musicxml+xml',
    buffer: Buffer.from(text.replace(/<work-title>[^<]*</, '<work-title>Round Trip<'), 'utf8'),
  })
  await expect(dialog.locator('.dialog-status')).toContainText('Added 1 tune')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Round Trip/)
  await expect(page.locator('[data-measure="0"] .chord .sr-only').first()).toHaveText(firstChord ?? '')

  // A damaged .mxl (compressed MusicXML) gets a clear message
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  await dialog.locator('input[type="file"]').setInputFiles({ name: 'song.mxl', mimeType: 'application/zip', buffer: Buffer.from('PK') })
  await expect(dialog.locator('.dialog-status')).toContainText('Not a ZIP file')
})

test('saves .openstand.json and re-opens it via Import dialog', async ({ page }) => {
  await page.getByRole('button', { name: 'Share' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Save as file/ }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/\.openstand\.json$/)
  const jsonText = await downloadText(download)
  const parsed = JSON.parse(jsonText) as { title: string }

  await page.getByRole('button', { name: 'Import', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Import tunes' })
  await expect(dialog).toBeVisible()
  await dialog.locator('input[type="file"]').setInputFiles({
    name: download.suggestedFilename(),
    mimeType: 'application/json',
    buffer: Buffer.from(jsonText, 'utf8'),
  })
  await expect(dialog.locator('.dialog-status')).toContainText('Added 1 tune')
  await dialog.getByRole('button', { name: 'Close' }).click()

  await page.locator('.menu-item', { hasText: 'Imported tunes' }).click()
  await expect(page.locator('.library-list .tune-title', { hasText: parsed.title }).first()).toBeVisible()
})

test('shows an error in Import dialog for a corrupt JSON file', async ({ page }) => {
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Import tunes' })
  await expect(dialog).toBeVisible()
  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'broken.openstand.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{ not valid json'),
  })
  await expect(dialog.locator('.dialog-status-error')).toBeVisible()
  await expect(dialog.locator('.dialog-status-error')).toContainText(/Invalid JSON/i)
})

test('imports a ChordPro song with its lyrics, from a file or pasted', async ({ page }) => {
  const song = '{title: Porch Song}\n{key: G}\n{start_of_verse}\n[G]Sitting on the [C]porch, [D7]all day\n{end_of_verse}\n'

  await page.getByRole('button', { name: 'Import', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Import tunes' })
  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'porch-song.cho',
    mimeType: 'text/plain',
    buffer: Buffer.from(song, 'utf8'),
  })
  await expect(dialog.locator('.dialog-status')).toContainText('Added 1 tune')
  await dialog.getByRole('button', { name: 'Close' }).click()

  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Porch Song/)
  await expect(page.locator('[data-measure="0"] .bar-lyrics')).toHaveText('Sitting on the')
  await expect(page.locator('[data-measure="2"] .chord .sr-only').first()).toHaveText('D7')

  // Pasted text works the same way
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  await dialog.getByRole('textbox').fill(song.replace('Porch Song', 'Pasted Song'))
  await dialog.getByRole('button', { name: 'Import', exact: true }).click()
  await expect(dialog.locator('.dialog-status')).toContainText('Added 1 tune')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Pasted Song/)
})

test('pasting a ChordPro song outside text fields imports it', async ({ page }) => {
  // A real copy and paste (Firefox drops the data of a scripted paste event): copy from a scratch
  // text area, remove it, then paste with the keyboard while nothing editable has focus
  await page.evaluate(() => {
    const area = document.createElement('textarea')
    area.id = 'copy-source'
    area.value = '{title: Pasted Outside}\n[Am]words [F]more [G]end'
    document.body.append(area)
  })
  await page.locator('#copy-source').selectText()
  await page.keyboard.press('ControlOrMeta+c')
  await page.evaluate(() => document.getElementById('copy-source')?.remove())
  await page.locator('[aria-label$="chord chart"]').first().click({ position: { x: 5, y: 5 } })
  await page.keyboard.press('ControlOrMeta+v')
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Pasted Outside/)
  await expect(page.locator('[data-measure="1"] .bar-lyrics')).toHaveText('more')
})

// A one-file .mxl built by hand: the score deflated, no container (the reader takes the first score)
function mxl(name: string, xml: string): Buffer {
  const data = deflateRawSync(Buffer.from(xml, 'utf8'))
  const raw = Buffer.byteLength(xml)
  const fname = Buffer.from(name)
  const head = Buffer.alloc(30)
  head.writeUInt32LE(0x04034b50, 0)
  head.writeUInt16LE(20, 4)
  head.writeUInt16LE(8, 8)
  head.writeUInt32LE(data.length, 18)
  head.writeUInt32LE(raw, 22)
  head.writeUInt16LE(fname.length, 26)
  const cen = Buffer.alloc(46)
  cen.writeUInt32LE(0x02014b50, 0)
  cen.writeUInt16LE(8, 10)
  cen.writeUInt32LE(data.length, 20)
  cen.writeUInt32LE(raw, 24)
  cen.writeUInt16LE(fname.length, 28)
  cen.writeUInt32LE(0, 42)
  const local = Buffer.concat([head, fname, data])
  const central = Buffer.concat([cen, fname])
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(1, 8)
  end.writeUInt16LE(1, 10)
  end.writeUInt32LE(central.length, 12)
  end.writeUInt32LE(local.length, 16)
  return Buffer.concat([local, central, end])
}

test('imports a compressed MusicXML (.mxl) file', async ({ page }) => {
  await page.getByRole('button', { name: 'Share' }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Download MusicXML/ }).click()])
  const xml = (await downloadText(download)).replace(/<work-title>[^<]*</, '<work-title>Zipped Tune<')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Import', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Import tunes' })
  await dialog.locator('input[type="file"]').setInputFiles({ name: 'zipped.mxl', mimeType: 'application/vnd.recordare.musicxml', buffer: mxl('score.musicxml', xml) })
  await expect(dialog.locator('.dialog-status')).toContainText('Added 1 tune')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('[aria-label$="chord chart"]').first()).toHaveAttribute('aria-label', /Zipped Tune/)
})
