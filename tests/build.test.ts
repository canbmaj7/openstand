import { expect, test } from 'vitest'
import { BasicMIDI } from 'spessasynth_core'
import { parseClickSound } from '../src/audio/clickSound'
import { arrange } from '../src/engine/arrange'
import { chorusLevel } from '../src/engine/build'
import { generateClicks } from '../src/engine/click'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { DRUM_NOTES } from '../src/styles/drums'
import { getStyle } from '../src/styles'

const chart = chartFromMeasures({ title: 'Build', style: 'medium-swing', key: 0, bpm: 120 }, Array.from({ length: 12 }, () => ['C7']))

test('the head is lighter, the solos grow, and the last chorus settles', () => {
  const levels = [0, 1, 2, 3, 4].map((c) => chorusLevel(c, 5))
  expect(levels[0]).toBeLessThan(levels[1])
  expect(levels[1]).toBeLessThan(levels[2])
  expect(levels[2]).toBeLessThan(levels[3])
  expect(levels[4]).toBeLessThan(levels[3])
  const waves = Array.from({ length: 9 }, (_, c) => chorusLevel(c, 99, true))
  expect(waves[4]).toBeGreaterThan(waves[1])
  expect(waves[5]).toBe(waves[1])
  for (const n of [1, 2, 3, 4, 50]) for (let c = 0; c < n; c++) expect(chorusLevel(c, n)).toBeGreaterThan(0.7)
})

test('it is heard in the notes of the band', () => {
  const once = (build?: 'choruses') => {
    const { midi, timeline } = arrange(chart, getStyle('medium-swing'), 0, 4, { countIn: 'off', build })
    const parsed = BasicMIDI.fromArrayBuffer(midi.slice().buffer)
    const start = (c: number) => timeline.bars.find((b) => b.chorus === c)!.start * parsed.timeDivision
    // Bass and piano: the drummer has another part under the tune (headDrums.ts)
    return [0, 2].map((c) => {
      const v = parsed.tracks.flatMap((t) => t.events).filter((e) => (e.statusByte & 0xf0) === 0x90 && (e.statusByte & 0xf) !== 9 && e.data[1] > 0 && e.ticks >= start(c) && e.ticks < start(c + 1)).map((e) => e.data[1])
      return v.reduce((a, b) => a + b, 0) / v.length
    })
  }
  // The band never plays the same chorus twice: twenty times over, chance evens out
  const loudness = (build?: 'choruses') => {
    const takes = Array.from({ length: 20 }, () => once(build))
    return [0, 1].map((i) => takes.reduce((sum, take) => sum + take[i], 0) / takes.length)
  }
  const [head, solo] = loudness('choruses')
  expect(solo / head).toBeGreaterThan(1.15)
  const [flatHead, flatSolo] = loudness()
  expect(Math.abs(flatSolo / flatHead - 1)).toBeLessThan(0.1)
})

test('the metronome can be a drum, still with a first beat', () => {
  const clicks = generateClicks(buildTimeline(chart, 0, 1, { countIn: 'off' }), 'all', 'claves')
  expect(new Set(clicks.map((c) => c.note))).toEqual(new Set([DRUM_NOTES.claves]))
  expect(clicks[0].velocity).toBeGreaterThan(clicks[1].velocity)
  expect(parseClickSound('nonsense')).toBe('metronome')
})
