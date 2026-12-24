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
  expect(starts).toHaveLength(9)
  starts.forEach((at, i) => expect(text.slice(at, at + 7)).toBe(`${i + 1} 0 obj`))
})
