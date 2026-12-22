import { expect, test } from 'vitest'
import { guideTones } from '../src/engine/guideTones'
import { parseSession } from '../src/formats/session'
import { knownCharts } from '../src/library/duplicates'
import { chartFromMeasures } from '../src/music/chart'
import { parseChord } from '../src/music/chords'

const walk = (...symbols: string[]) => {
  let prev: number[] = []
  return symbols.map((s) => (prev = guideTones(parseChord(s)!, prev)))
}

test('a ii-V-I moves one note at a time', () => {
  const [two, five, one] = walk('D-7', 'G7', 'C^7')
  expect(two.map((n) => n % 12).sort()).toEqual([0, 5])
  expect(five.map((n) => n % 12).sort((a, b) => a - b)).toEqual([5, 11])
  expect(one.map((n) => n % 12).sort((a, b) => a - b)).toEqual([4, 11])
  expect(Math.abs(five[0] - two[0]) + Math.abs(five[1] - two[1])).toBe(1)
  expect(Math.abs(one[0] - five[0]) + Math.abs(one[1] - five[1])).toBe(1)
})

test('two notes for every kind of chord, and never far from the middle', () => {
  for (const pair of walk('C', 'C-', 'C5', 'Csus', 'C7sus', 'Co7', 'Ch7', 'C6', 'C7b9', 'F7', 'Bb7', 'Eb7', 'Ab7', 'Db7', 'Gb7', 'B7')) {
    expect(pair).toHaveLength(2)
    expect(pair[0]).toBeGreaterThanOrEqual(50)
    expect(pair[1]).toBeLessThanOrEqual(69)
  }
})

test('a practice link carries it', () => {
  expect(parseSession({ practice: { guideTones: true } }, 4)?.practice.guideTones).toBe(true)
  expect(parseSession({ practice: { guideTones: 'yes' } }, 4)?.practice.guideTones).toBeUndefined()
})

test('an import knows the same chart, another version and a new tune', () => {
  const tune = (title: string, chord: string) => chartFromMeasures({ title, style: 'medium-swing', key: 0, bpm: 120 }, [[chord]])
  const here = [{ id: 'a', chart: tune('Águas, de Março', 'C7'), source: 'import' as const, playlist: 'x', addedAt: 1 }]
  expect(knownCharts([tune('Aguas de Marco', 'C7'), tune('Águas de Março', 'F7'), tune('Something', 'C7')], here)).toEqual(['same', 'version', null])
})
