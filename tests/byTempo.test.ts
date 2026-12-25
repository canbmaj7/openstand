import { BasicMIDI } from 'spessasynth_core'
import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { atTempo, swingAt } from '../src/engine/byTempo'
import { ring } from '../src/engine/pianist'
import { chartFromMeasures } from '../src/music/chart'
import { withSwing } from '../src/music/swingFeel'
import { getStyle } from '../src/styles'

const swing = getStyle('medium-swing')
const chart = chartFromMeasures({ title: 'T', style: 'medium-swing', key: 0, bpm: 140, time: [4, 4] }, Array.from({ length: 8 }, (_, i) => [i % 2 ? 'G7' : 'D-7']))

/** The drum kits asked for on channel 10, in order. */
const kits = (midi: Uint8Array) =>
  BasicMIDI.fromArrayBuffer(new Uint8Array(midi).buffer).tracks.flatMap((t) => t.events.flatMap((e) => (e.statusByte === 0xc9 ? [e.data[0]] : [])))

describe('the band plays to the tempo', () => {
  test('swing gets straighter as the tempo goes up, never harder than the style', () => {
    expect(swingAt(0.66, 120)).toBe(0.66)
    expect(swingAt(0.66, 220)).toBeCloseTo(0.62)
    expect(swingAt(0.58, 260)).toBeCloseTo(0.58)
    expect(swingAt(0.66, 360)).toBe(0.55)
    expect(swingAt(0.5, 300)).toBe(0.5)
  })

  test('a swing the player picked stays', () => {
    expect(atTempo(withSwing(swing, 0.7), 300).swing).toBe(0.7)
  })

  test('a slow tune starts on brushes and goes to sticks for the solos', () => {
    expect(kits(arrange(chart, swing, 0, 3, {}, 120, { tempo: 90 }).midi)).toEqual([40, 32])
    expect(kits(arrange(chart, swing, 0, 3, {}, 120, { tempo: 150 }).midi)).toEqual([32])
    expect(kits(arrange(chart, swing, 0, 1, {}, 120, { tempo: 90 }).midi)).toEqual([32])
  })

  test('chords connect when it is slow and still speak when it is fast', () => {
    for (let i = 0; i < 50; i++) {
      expect(ring(0.4, 2, 70)).toBeGreaterThan(1.5)
      expect(ring(0.2, 1, 280)).toBeGreaterThan(0.6)
      expect(ring(0.4, 0.5, 300)).toBeLessThanOrEqual(0.45 + 1e-9)
    }
  })
})
