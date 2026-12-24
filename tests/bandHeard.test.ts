import { expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { getStyle } from '../src/styles'
import { heardAt } from '../src/ui/bandHeard'
import { positionAt } from '../src/ui/playbackPosition'
import { EXERCISES } from '../src/music/exercises'
import { spelledWith } from '../src/music/spelling'
import { parseChord } from '../src/music/chords'

test('the notes shown are the ones the bass and the chords are holding', () => {
  const event = (channel: number, note: number, from: number, beats: number) => ({ tick: from * 480, channel, note, velocity: 80, duration: beats * 480 })
  const events = [event(0, 36, 0, 1), event(1, 64, 0, 2), event(1, 60, 0, 2), event(9, 42, 0, 4)]
  expect(heardAt(events, 0.5)).toEqual({ chords: [60, 64], bass: [36] })
  expect(heardAt(events, 1)).toEqual({ chords: [60, 64], bass: [] })
  expect(heardAt(events, 2)).toEqual({ chords: [], bass: [] })
})

test('an arrangement hands out what the bass and the chords play, and the bar that comes next', () => {
  const { chart } = EXERCISES[0]
  const { band, timeline } = arrange(chart, getStyle(chart.style), 0, 1)
  const start = timeline.countIn
  expect(heardAt(band, start + 0.2).bass).toHaveLength(1)
  expect(positionAt(timeline, start + 1)?.nextMeasure).toBe(1)
})

test('black keys can always be flats, or always sharps', () => {
  expect(spelledWith(parseChord('F#7/A#')!, 'flats').spelled).toEqual({ root: 'Gb', bass: 'Bb' })
  expect(spelledWith(parseChord('Bb7')!, 'sharps').spelled).toEqual({ root: 'A#', bass: 'A#' })
})
