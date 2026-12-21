import { describe, expect, test } from 'vitest'
import { chartFromMeasures } from '../src/music/chart'
import { findProgression, parseProgression } from '../src/music/findChords'

const chart = (...bars: string[][]) => chartFromMeasures({ title: 'T', style: 'medium-swing', key: 0, bpm: 120 }, bars)
const find = (query: string, ...bars: string[][]) => {
  const p = parseProgression(query)
  return p ? findProgression(chart(...bars), p) : null
}

describe('finding a progression', () => {
  test('numerals match in any key and give the first bar', () => {
    expect(find('ii V I', ['C^7'], ['F-7'], ['Bb7'], ['Eb^7'])).toBe(1)
    expect(find('ii-V-I', ['F-7', 'Bb7'], ['Eb6'])).toBe(0)
    expect(find('ii V I', ['C^7'], ['F7'], ['Bb7'], ['Eb^7'])).toBe(-1)
  })

  test('a minor two-five-one may have a half-diminished ii', () => {
    expect(find('ii V i', ['Dh7'], ['G7b9'], ['C-6'])).toBe(0)
    expect(find('iiø V i', ['D-7'], ['G7'], ['C-6'])).toBe(-1)
    expect(find('ii V i', ['Dh7'], ['G7b9'], ['C^7'])).toBe(-1)
  })

  test('a 7 makes a numeral dominant, a flat lowers it', () => {
    expect(find('I VI7 ii V', ['F^7'], ['D7'], ['G-7'], ['C7'])).toBe(0)
    expect(find('I bVII7', ['C^7'], ['Bb7'])).toBe(0)
  })

  test('chord symbols match as written, however they are typed', () => {
    expect(find('Dm7 G7 Cmaj7', ['A-7'], ['D-7', 'G7'], ['C^7'])).toBe(1)
    expect(find('Dm7 G7 Cmaj7', ['E-7', 'A7'], ['D^7'])).toBe(-1)
  })

  test('held and repeated chords count once; N.C. breaks the line', () => {
    expect(find('ii V I', ['D-7'], [], ['D-9'], ['G7'], ['G13'], ['C6'])).toBe(0)
    const broken = chart(['D-7'], ['G7'], ['C6'])
    broken.bars[1].chords.unshift({ symbol: null, beats: 1 })
    expect(findProgression(broken, parseProgression('ii V')!)).toBe(-1)
  })

  test('ordinary searches are not progressions', () => {
    for (const q of ['', 'V', 'C7', 'autumn', 'blue bossa', 'all the things', 'jazz blues', 'Miles']) {
      expect(parseProgression(q), q).toBeNull()
    }
  })
})
