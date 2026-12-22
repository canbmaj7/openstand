import { expect, test } from 'vitest'
import { chartFromMeasures } from '../src/music/chart'
import { chordKey, parseChord } from '../src/music/chords'
import { guitarPath, sharedStrings, stepAt, tuneSteps } from '../src/music/guitarPath'
import type { FretShape } from '../src/music/fretboard'

const chart = chartFromMeasures({ title: 'Path', style: 'medium-swing', key: 0, bpm: 120 }, [['Dm7', 'G7'], ['C^7'], ['C^7'], ['A7']])
const chords = (...symbols: string[]) => symbols.map((s) => parseChord(s)!)
const middle = (s: FretShape) => {
  const f = s.frets.filter((x): x is number => x !== null && x > 0)
  return f.reduce((a, b) => a + b, 0) / f.length
}

test('a repeated chord is one step, and the steps follow the key', () => {
  const steps = tuneSteps(chart, 0)
  expect(steps.map((s) => [s.bar, s.at])).toEqual([[0, 0], [0, 0.5], [1, 0], [3, 0]])
  expect(chordKey(tuneSteps(chart, 2)[2].chord)).toBe(chordKey(parseChord('D^7')!))
})

test('the step is found from the place in the tune', () => {
  const steps = tuneSteps(chart, 0)
  expect([stepAt(steps, 0, 0), stepAt(steps, 0, 0.25), stepAt(steps, 0, 0.5), stepAt(steps, 2, 0.75), stepAt(steps, 3, 0)]).toEqual([0, 0, 1, 2, 3])
})

test('the hand stays in one place through a ii-V-I, near the fret asked for', () => {
  const tune = chords('Dm7', 'G7', 'C^7', 'Am7')
  for (const near of [3, 9]) {
    const path = guitarPath(tune, 'drop2', near)
    expect(path).toHaveLength(4)
    path.slice(1).forEach((shape, i) => expect(Math.abs(middle(shape) - middle(path[i]))).toBeLessThan(3))
  }
  const average = (near: number) => guitarPath(tune, 'drop2', near).reduce((sum, s) => sum + middle(s), 0) / 4
  expect(average(9)).toBeGreaterThan(average(3) + 2)
})

test('every kind of shape has a way, even for chords without that voicing', () => {
  for (const kind of ['open', 'shell', 'drop2', 'drop3', 'ukulele'] as const) expect(guitarPath(chords('C5', 'G7', 'Fsus2'), kind, 3).every(Boolean)).toBe(true)
  expect(guitarPath([], 'open', 3)).toEqual([])
})

test('only pressed strings count as fingers that stay', () => {
  const shape = (...frets: (number | null)[]): FretShape => ({ frets, baseFret: 1 })
  expect(sharedStrings(shape(null, 3, 2, 0, 1, 0), shape(null, 0, 2, 2, 1, 0))).toBe(2)
})
