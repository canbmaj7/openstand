import { expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { generatePad } from '../src/engine/pad'
import { buildTimeline } from '../src/engine/timeline'
import { joinHeldChords } from '../src/engine/trade'
import { parseSession } from '../src/formats/session'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle } from '../src/styles'

const chart = chartFromMeasures({ title: 'Pad', style: 'medium-swing', key: 0, bpm: 120 }, [['D-7'], ['D-7'], ['G7'], ['C^7']])

test('each chord is held to the next one, close to where the last one was', () => {
  const slots = joinHeldChords(buildTimeline(chart, 0, 1, { countIn: 'off' }).slots.filter((s) => s.measure >= 0))
  const events = generatePad(slots)
  const starts = [...new Set(events.map((e) => e.tick))]
  expect(starts.length).toBeGreaterThanOrEqual(3)
  for (const [i, tick] of starts.entries()) {
    const chord = events.filter((e) => e.tick === tick)
    expect(chord.length).toBeGreaterThanOrEqual(3)
    if (i + 1 < starts.length) for (const e of chord) expect(e.tick + e.duration).toBeLessThanOrEqual(starts[i + 1])
    for (const e of chord) {
      expect(e.note).toBeGreaterThanOrEqual(48)
      expect(e.note).toBeLessThanOrEqual(88)
    }
  }
  // Two bars of D minor are one long chord
  expect(events[0].duration).toBeGreaterThan(events.find((e) => e.tick === starts[1])!.duration * 1.5)
})

test('a pad adds one track, and none when it is off', () => {
  const tracks = (pad?: 'strings') => new DataView(arrange(chart, getStyle('ballad'), 0, 1, { pad }).midi.buffer).getUint16(10)
  expect(tracks('strings')).toBe(tracks() + 1)
})

test('a practice link carries it', () => {
  expect(parseSession({ practice: { pad: 'choir' } }, 4)?.practice.pad).toBe('choir')
  expect(parseSession({ practice: { pad: 'toString' } }, 4)?.practice.pad).toBeUndefined()
})
