import { expect, test } from 'vitest'
import { harmonyOf, markTwins } from '../src/library/twins'
import type { Chart } from '../src/music/chart'
import type { Tune } from '../src/music/songs'
import { transposeChart } from '../src/music/transposeChart'

const chart = (title: string, symbols: string[], more: Partial<Chart> = {}): Chart => ({
  format: 'openstand-chart', version: 1, title, style: 'medium-swing', key: 0, bpm: 120, time: [4, 4],
  bars: symbols.map((symbol) => ({ cells: 4, chords: [{ symbol, beats: 4 }] })),
  ...more,
})
const tune = (id: string, c: Chart): Tune => ({ id, chart: c, source: 'example', addedAt: 0 })

test('the key, the looks and the style make no other harmony; the chords, the bass and the form do', () => {
  const base = chart('A', ['D-7', 'G7/B', 'C6/9'])
  const same = harmonyOf(base)
  for (let key = 0; key < 12; key++) expect(harmonyOf(transposeChart(base, key))).toBe(same)
  expect(harmonyOf({ ...base, style: 'bossa-nova', bpm: 90, bars: base.bars.map((b, i) => ({ ...b, section: 'A', rowStart: i === 0, cells: 8 })) })).toBe(same)
  expect(harmonyOf(chart('A', ['D-7', 'G7', 'C6/9']))).not.toBe(same)
  expect(harmonyOf(chart('A', ['D-7', 'G7b9/B', 'C6/9']))).not.toBe(same)
  expect(harmonyOf({ ...base, bars: base.bars.map((b, i) => (i === 2 ? { ...b, repeatEnd: true } : b)) })).not.toBe(same)
  expect(harmonyOf({ ...base, time: [3, 4] })).not.toBe(same)
})

test('only a later tune of the same name and chords is a twin', () => {
  const blue = chart('Blue Room, The', ['C6', 'G7'])
  const marked = markTwins([
    tune('a', blue),
    tune('b', transposeChart({ ...blue, title: 'Blue Room (the)' }, 5)),
    tune('c', chart('Blue Room, The', ['C6', 'Db7'])),
    tune('d', { ...blue, title: 'Another' }),
  ])
  expect(marked.map((t) => t.twin ?? false)).toEqual([false, true, false, false])
})
