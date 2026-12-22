import { describe, expect, test } from 'vitest'
import { chartFromMeasures } from '../src/music/chart'
import { hiddenFraction, hideOrder, isBarHidden, parseHideChords } from '../src/music/hideChords'

describe('parseHideChords', () => {
  test('accepts valid modes and falls back to off', () => {
    expect(parseHideChords('off')).toBe('off')
    expect(parseHideChords('gradual')).toBe('gradual')
    expect(parseHideChords('all')).toBe('all')
    expect(parseHideChords(null)).toBe('off')
    expect(parseHideChords(undefined)).toBe('off')
    expect(parseHideChords('')).toBe('off')
    expect(parseHideChords('some')).toBe('off')
    expect(parseHideChords(1)).toBe('off')
  })
})

describe('hiddenFraction', () => {
  test('returns expected fraction per mode and chorus', () => {
    for (const chorus of [0, 1, 2, 3, 4, 8]) {
      expect(hiddenFraction('off', chorus)).toBe(0)
      expect(hiddenFraction('all', chorus)).toBe(1)
    }

    expect(hiddenFraction('gradual', -1)).toBe(0)
    expect(hiddenFraction('gradual', 0)).toBe(0)
    expect(hiddenFraction('gradual', 1)).toBe(0.25)
    expect(hiddenFraction('gradual', 2)).toBe(0.5)
    expect(hiddenFraction('gradual', 3)).toBe(0.75)
    expect(hiddenFraction('gradual', 4)).toBe(1)
    expect(hiddenFraction('gradual', 5)).toBe(1)
  })
})

describe('hideOrder', () => {
  const chart = chartFromMeasures({ title: 'Order', style: 'medium-swing', key: 0, bpm: 120 }, [
    ['C^7'], ['F7'], ['D-7'], ['G7'], ['C^7'], ['Eb^7'], ['Eb^7'], ['Ab7'],
    ['C^7'], ['F7'], ['Bb-7'], ['E7'],
  ])
  chart.bars[0].section = 'A'
  chart.bars[8].section = 'B'
  const order = hideOrder(chart)
  const hidden = (fraction: number) => chart.bars.flatMap((_, i) => (isBarHidden(order, i, fraction) ? [i] : []))

  test('hides none at 0, half at a half and all at 1', () => {
    expect(hidden(0)).toEqual([])
    expect(hidden(0.5)).toHaveLength(6)
    expect(hidden(1)).toHaveLength(12)
  })

  test('a bar once hidden stays hidden', () => {
    for (const [less, more] of [[0.25, 0.5], [0.5, 0.75], [0.75, 1]]) expect(hidden(more)).toEqual(expect.arrayContaining(hidden(less)))
  })

  test('repeats go first, then the ii-V, and the sections start last', () => {
    // Bar 7 repeats bar 6, and bar 10 is bar 2 again
    expect(hidden(2 / 12)).toEqual([6, 9])
    expect(hidden(5 / 12)).toEqual([2, 3, 4, 6, 9])
    expect(hidden(10 / 12)).not.toEqual(expect.arrayContaining([0]))
    expect(hidden(10 / 12)).not.toEqual(expect.arrayContaining([8]))
  })
})
