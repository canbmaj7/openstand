import { describe, expect, test } from 'vitest'
import { parseChord } from '../src/music/chords'
import { jazzGuitarShapes } from '../src/music/jazzGuitar'

const OPEN = [4, 9, 2, 7, 11, 4]
const frets = (symbol: string, kind: 'shell' | 'drop2' | 'drop3') =>
  jazzGuitarShapes(parseChord(symbol)!, kind).map((s) => s.frets.map((f) => f ?? 'x').join(' '))
const pcs = (symbol: string, kind: 'shell' | 'drop2' | 'drop3') =>
  jazzGuitarShapes(parseChord(symbol)!, kind).map((s) =>
    [...new Set(s.frets.flatMap((f, i) => (f === null ? [] : [(OPEN[i] + f) % 12])))].sort((a, b) => a - b),
  )

describe('jazz guitar voicings', () => {
  test('are the grips players know', () => {
    expect(frets('G7', 'shell')).toEqual(['3 x 3 4 x x', 'x 10 9 10 x x'])
    expect(frets('C^7', 'shell')).toEqual(['x 3 2 4 x x', '8 x 9 9 x x'])
    expect(frets('G7', 'drop3')).toEqual(['3 x 3 4 3 x', 'x 10 x 10 12 10'])
    expect(frets('D-7', 'drop2')).toContain('x x 3 5 3 5')
    expect(frets('F^7', 'drop2')).toContain('x x 3 5 5 5')
  })

  test('hold the notes of the symbol', () => {
    for (const notes of pcs('C7b9', 'drop2')) expect(notes).toEqual([1, 4, 7, 10])
    for (const notes of pcs('C9', 'drop2')) expect(notes).toEqual([2, 4, 7, 10])
    for (const notes of pcs('C13', 'drop2')) expect(notes).toEqual([2, 4, 9, 10])
    for (const notes of pcs('C7b9b13', 'drop2')) expect(notes).toEqual([1, 4, 8, 10])
    for (const notes of pcs('Ch7', 'drop3')) expect(notes).toEqual([0, 3, 6, 10])
    expect(jazzGuitarShapes(parseChord('C5')!, 'drop2')).toEqual([])
  })

  test('exist in every key and fit the hand', () => {
    for (const root of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])
      for (const suffix of ['^7', '-7', '7', 'h7', 'o7', '6', '-6', '7b9', '7alt', '9', '13', '7sus', '-^7'])
        for (const kind of ['shell', 'drop2', 'drop3'] as const) {
          const shapes = jazzGuitarShapes(parseChord(root + suffix)!, kind)
          expect(shapes.length, `${root}${suffix} ${kind}`).toBeGreaterThanOrEqual(kind === 'drop2' ? 2 : 1)
          for (const { frets: f, baseFret } of shapes)
            for (const fret of f) if (fret !== null) expect(fret - baseFret).toBeLessThan(4)
        }
  })
})
