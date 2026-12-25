import { expect, test } from 'vitest'
import { soundFilesFor } from '../src/audio/soundBank'
import { arrange, CHANNELS } from '../src/engine/arrange'
import { isBreak } from '../src/engine/breaks'
import { holdOverBass } from '../src/engine/trade'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle } from '../src/styles'

const chart = (measures: (string | null)[][], key = 0) => chartFromMeasures({ title: 'T', style: 'medium-swing', key, bpm: 120 }, measures)
const held = (measures: (string | null)[][]) =>
  holdOverBass(buildTimeline(chart(measures), 0, 1, { countIn: 'off' }).slots)
    .filter((s) => s.measure >= 0)
    .map((s) => [s.measure, s.chord.root, s.beats])

test('one chord is held while only its bass moves', () => {
  expect(held([['C-7', 'C-7/Bb'], ['A-7b5', 'D7']])).toEqual([[0, 0, 4], [1, 9, 2], [1, 2, 2]])
  // another chord, the same chord struck again, and the next bar are left as they are
  expect(held([['C-7', 'F7/C'], ['C-7'], ['C-7/Bb']])).toEqual([[0, 0, 2], [0, 5, 2], [1, 0, 4], [2, 0, 4]])
})

test('the bass still plays every written bass note', () => {
  for (let i = 0; i < 10; i++) {
    const { band, timeline } = arrange(chart([['C-7', 'C-7/Bb'], ['A-7b5', 'D7']]), getStyle('ballad'), 0, 1, { countIn: 'off' })
    const third = band.filter((e) => e.channel === CHANNELS.bass && Math.abs(e.tick / 480 - timeline.bars[0].start - 2) < 0.1)
    expect(third.map((e) => e.note % 12)).toContain(10)
  }
})

test('the count-in can be the first note of the key, in any key, on a piano', () => {
  const swing = getStyle('medium-swing')
  const click = (transpose: number, countInSound?: 'key') => arrange(chart([['Eb^7'], ['Bb7']], 3), swing, transpose, 1, {}, 120, { countInSound, countInApart: true }).midi
  const notes = (midi: Uint8Array) => {
    const out = new Set<number>()
    for (let i = 0; i < midi.length - 2; i++) if (midi[i] === (0x90 | CHANNELS.count) && midi[i + 2] >= 60 && midi[i + 2] < 128) out.add(midi[i + 1])
    return out
  }
  expect(notes(click(0, 'key'))).toContain(63)
  expect(notes(click(2, 'key'))).toContain(65)
  expect(notes(click(0))).toContain(37)
  expect(soundFilesFor(arrange(chart([['C7']]), getStyle('gypsy-swing') ?? swing, 0, 1, {}, 120, { countInSound: 'key', countInApart: true }).midi)).toContain('piano')
})

test('a tune that ends on N.C. gets no last chord', () => {
  const ending = (measures: (string | null)[][]) => {
    const { band, timeline } = arrange(chart(measures), getStyle('medium-swing'), 0, 1, { countIn: 'off' })
    const last = timeline.bars.at(-1)!
    expect(last.measure).toBe(-1)
    return band.filter((e) => e.tick / 480 >= last.start - 0.05).length
  }
  expect(ending([['C7'], ['G7', null]])).toBe(0)
  expect(ending([['C7'], [null, 'G7']])).toBeGreaterThan(2)
})

test('a break may share its text with another note', () => {
  for (const text of ['Break', 'Break, 3x', '3x, break', 'drum break']) expect(isBreak(text), text).toBe(true)
  for (const text of ['breakdown', 'after the break', undefined]) expect(isBreak(text), text).toBe(false)
})
