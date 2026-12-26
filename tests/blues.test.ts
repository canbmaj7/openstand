import { expect, test } from 'vitest'
import { generateBass } from '../src/engine/bass'
import { PPQ } from '../src/engine/events'
import { buildTimeline } from '../src/engine/timeline'
import { mapStyle } from '../src/formats/ireal'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle } from '../src/styles'
import type { DrumName } from '../src/styles/drums'

const at = (id: string, drum: DrumName, louder = 0) =>
  getStyle(id).drums.grooves.middle[0].hits.filter(([, d, vel]) => d === drum && vel > louder).map(([p]) => p).sort((a, b) => a - b)
const EVERY = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]

test('each shuffle gives the shuffle to its own part of the kit', () => {
  expect(at('chicago-shuffle', 'snare')).toEqual(EVERY)
  expect(at('chicago-shuffle', 'hhClosed')).toEqual([0, 1, 2, 3])
  expect(at('texas-shuffle', 'snare')).toEqual(EVERY)
  expect(at('texas-shuffle', 'ride')).toEqual(EVERY)
  expect(at('texas-shuffle', 'kick')).toEqual([0, 2])
  for (const id of ['chicago-shuffle', 'texas-shuffle']) expect(at(id, 'snare', 90), id).toEqual([1, 3])
  expect(at('flat-tire', 'kick')).toEqual([0, 1, 2, 3])
  expect(at('flat-tire', 'snare')).toEqual([0.5, 1.5, 2.5, 3.5])
})

test('the rhumba bass climbs the chord on one, the "and" of two, and four', () => {
  const chart = chartFromMeasures({ title: 'R', style: 'rhumba-blues', key: 0, bpm: 126 }, [['C7'], ['F7'], ['G7'], ['C7']])
  const { slots } = buildTimeline(chart, 0, 1, { countIn: 'off' })
  const bass = generateBass(slots, getStyle('rhumba-blues').bass, 0.5)
  for (const slot of slots.filter((s) => s.measure >= 0)) {
    const tones = [0, 1.5, 3].map((beat) => bass.find((e) => Math.abs(e.tick / PPQ - slot.start - beat) < 0.08)?.note)
    expect((tones[0]! - slot.chord.root) % 12).toBe(0)
    expect((tones[1]! - tones[0]! + 24) % 12).toBe(4)
    expect(tones[2]).toBeDefined()
  }
})

test('blues names from iReal Pro find them', () => {
  const names: Record<string, string> = {
    'Blues-Chicago Shuffle': 'chicago-shuffle', 'Blues-Texas Rock': 'texas-shuffle', 'Blues-Flat Tire': 'flat-tire', 'Blues-Funky': 'funk', 'Blues-Gospel': 'gospel',
    'Blues-Mo-Slo': 'slow-blues', 'Jump Blues': 'jump-blues', Rhumba: 'rhumba-blues', 'Rumba Blues': 'rhumba-blues', Rumba: 'guaguanco', Blues: 'shuffle', 'Blues-Shuffle': 'shuffle',
  }
  for (const [name, id] of Object.entries(names)) expect(mapStyle(name), name).toBe(id)
})
