import { expect, test } from 'vitest'
import { pdfOf } from '../src/ui/chartPdf'

test('a PDF has a page for every picture, and a table that points at its objects', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9])
  const pdf = pdfOf([1, 2].map(() => ({ jpeg, width: 30, height: 40, paper: [595.5, 842.25] as [number, number] })), 'Água')
  const text = String.fromCharCode(...pdf)
  expect(text).toMatch(/^%PDF-1\.4/)
  expect(text.match(/\/Type \/Page /g)).toHaveLength(2)
  expect(text).toContain('<feff00c1006700750061>')
  const table = Number(/startxref\n(\d+)/.exec(text)![1])
  expect(text.slice(table, table + 4)).toBe('xref')
  const starts = [...text.slice(table).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]))
  // the catalog, the pages, the title, three for each page, three for the font, three for the tree
  expect(starts).toHaveLength(15)
  starts.forEach((at, i) => expect(text.slice(at, at + 8)).toMatch(new RegExp(`^${i + 1} 0 obj`)))
})

test('the words lie unseen over the picture, in reading order and tagged', () => {
  const words = (text: string, y: number) => ({ text, x: 10, y, width: 50, height: 20 })
  const blocks = [
    { tag: 'H1' as const, words: [words('Água', 0)] },
    { tag: 'P' as const, words: [words('B♭7', 40), words('  ', 40)] },
  ]
  const pdf = String.fromCharCode(...pdfOf([{ jpeg: new Uint8Array([1]), width: 3, height: 4, paper: [300, 400], blocks }], 'Água', 'tr'))
  expect(pdf).toContain('/Lang (tr)')
  expect(pdf).toContain('<00c1006700750061 0020>'.replace(' ', ''))
  expect(pdf).toContain('1 0 0 1 10.00 344.00 Tm <0042266d00370020> Tj')
  expect(pdf.match(/ Tj/g)).toHaveLength(2)
  expect(pdf.match(/3 Tr/g)).toHaveLength(2)
  expect(pdf).toMatch(/\/S \/H1 [^>]*\/K 0 >>/)
  for (const [, said, body] of pdf.matchAll(/<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g)) expect(body.length).toBe(Number(said))
})
