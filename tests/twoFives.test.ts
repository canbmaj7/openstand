import { expect, test } from 'vitest'
import { chartFromMeasures } from '../src/music/chart'
import { chordSpellLabel } from '../src/music/chords'
import { findTwoFives } from '../src/music/findChords'

const find = (...bars: string[][]) =>
  findTwoFives(chartFromMeasures({ title: 'T', style: 'medium-swing', key: 0 }, bars)).map(
    (p) => `${p.chords.map((c) => chordSpellLabel(c, 0)).join(' ')} ${p.from + 1}-${p.to + 1}`,
  )

test('finds ii-V-Is in major and minor, with the bars they take', () => {
  expect(find(['C^7'], ['D-7'], ['G7'], ['C^7'], ['C^7'])).toEqual(['D-7 G7 Cmaj7 2-4'])
  expect(find(['D-7', 'G7'], ['C6'])).toEqual(['D-7 G7 C6 1-2'])
  expect(find(['Dh7'], ['G7b9'], ['C-6'])).toEqual(['Dø7 G7b9 C-6 1-3'])
})

test('a ii-V that goes elsewhere is kept without the I; the tritone substitute counts', () => {
  expect(find(['D-7', 'G7'], ['E-7', 'A7'], ['D7'])).toEqual(['D-7 G7 1-1', 'E-7 A7 D7 2-3'])
  expect(find(['D-7'], ['Db7'], ['C^7'])).toEqual(['D-7 Db7 Cmaj7 1-3'])
  expect(find(['C7'], ['F7'], ['G7'])).toEqual([])
})

test('of a long ii only the last two bars are in the loop', () => {
  expect(find(['D-7'], ['D-7'], ['D-7'], ['D-7'], ['G7'], ['C^7'])).toEqual(['D-7 G7 Cmaj7 3-6'])
})
