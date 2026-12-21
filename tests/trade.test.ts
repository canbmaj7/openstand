import { describe, expect, test } from 'vitest'
import { arrange, CHANNELS } from '../src/engine/arrange'
import { toTicks } from '../src/engine/events'
import { rampStep } from '../src/engine/ramp'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { chorusBpm } from '../src/music/practice'
import { getStyle, STYLES } from '../src/styles'
import { positionAt } from '../src/ui/playbackPosition'
import { BasicMIDI } from 'spessasynth_core'

const blues = chartFromMeasures({ title: 'Trading Blues', style: 'medium-swing', key: 5, bpm: 120 }, [
  ['F7'], ['Bb7'], ['F7'], ['F7'], ['Bb7'], ['Bb7'], ['F7'], ['D7'], ['G-7'], ['C7'], ['F7'], ['C7'],
])

// Note-ons of one channel as [tick, note]
function notes(midi: Uint8Array, channel: number): [number, number][] {
  const copy = midi.slice()
  const parsed = BasicMIDI.fromArrayBuffer(copy.buffer as ArrayBuffer)
  return parsed.tracks
    .flatMap((t) => t.events)
    .filter((e) => (e.statusByte & 0xf0) === 0x90 && (e.statusByte & 0x0f) === channel && e.data[1] > 0)
    .map((e): [number, number] => [e.ticks, e.data[0]])
    .sort((a, b) => a[0] - b[0])
}

describe('trading with the band', () => {
  test('every second group of four bars is the player’s, counted on across choruses', () => {
    const { bars } = buildTimeline(blues, 0, 2, { trade: 4 })
    const played = bars.filter((b) => b.measure >= 0)
    expect(played.map((b) => (b.solo ? 'you' : 'band'))).toEqual(
      ['band', 'you', 'band', 'you', 'band', 'you'].flatMap((who) => Array(4).fill(who)),
    )
    expect(bars.at(-1)?.solo).toBeUndefined()
  })

  test('bass and comping rest in the player’s turn, someone keeps time, in every style', () => {
    for (const style of STYLES) {
      const { midi, timeline } = arrange(blues, style, 0, 2, { trade: 4 })
      const solo = timeline.bars.filter((b) => b.solo)
      expect(solo.length).toBe(12)
      const slack = toTicks(0.1) // humanized timing, and an anticipated chord belongs to the band's next turn
      const inside = (tick: number) =>
        solo.some((b) => tick >= toTicks(b.start) + slack && tick < toTicks(b.start + b.beats) - toTicks(0.6))
      // Gypsy jazz has no drummer: its rhythm guitar keeps going
      const drummer = style.drums.grooves.middle.some((g) => g.hits.length > 0)
      for (const part of drummer ? (['bass', 'comp'] as const) : (['bass'] as const)) {
        const list = notes(midi, CHANNELS[part])
        expect(list.length, `${style.id} ${part}`).toBeGreaterThan(0)
        expect(list.filter(([tick]) => inside(tick)), `${style.id} ${part}`).toEqual([])
      }
      expect(notes(midi, drummer ? CHANNELS.drums : CHANNELS.comp).some(([tick]) => inside(tick)), style.id).toBe(true)
    }
  })

  test('the position on the stand says whose turn it is', () => {
    const timeline = buildTimeline(blues, 0, 1, { trade: 4, countIn: 'off' })
    expect(positionAt(timeline, 0)?.solo).toBeUndefined()
    expect(positionAt(timeline, 16)?.solo).toBe(true)
    expect(positionAt(timeline, 32)?.solo).toBeUndefined()
  })
})

describe('long chords', () => {
  test('one chord per change, held over the bars it lasts', () => {
    const { midi, timeline } = arrange(blues, getStyle('medium-swing'), 0, 1, { longChords: true, countIn: 'off' })
    const hits = new Set(notes(midi, CHANNELS.comp).map(([tick]) => Math.round(tick / toTicks(1))))
    // F7 at bar 1; Bb7 2; F7 3-4; Bb7 5-6; F7 7; D7 8; G-7 9; C7 10; F7 11; C7 12; the ending
    expect([...hits]).toEqual([0, 4, 8, 16, 24, 28, 32, 36, 40, 44, 48])
    expect(timeline.slots.length).toBe(13)
  })
})

describe('tempo up and back down', () => {
  test('climbs to the middle and returns', () => {
    expect([0, 1, 2, 3, 4].map((c) => rampStep(c, 1, 5))).toEqual([0, 1, 2, 1, 0])
    expect([0, 1, 2, 3].map((c) => rampStep(c, 1, 4))).toEqual([0, 1, 1, 0])
    expect([0, 1, 2, 3, 4, 5].map((c) => rampStep(c, 2, 6))).toEqual([0, 0, 1, 1, 0, 0])
    expect([0, 1, 2].map((c) => rampStep(c, 1))).toEqual([0, 1, 2])
    expect(chorusBpm(120, 4, 1, 2, 5)).toBe(128)
    expect(chorusBpm(120, 4, 1, 4, 5)).toBe(120)
  })

  test('is written into MIDI exports', () => {
    const { midi } = arrange(blues, getStyle('medium-swing'), 0, 3, {}, 120, { ramp: { bpm: 10, every: 1, back: true } })
    const parsed = BasicMIDI.fromArrayBuffer(midi.slice().buffer as ArrayBuffer)
    const tempos = [...parsed.tempoChanges].sort((a, b) => a.ticks - b.ticks).map((t) => Math.round(t.tempo))
    expect(tempos.slice(-3)).toEqual([120, 130, 120])
  })
})
