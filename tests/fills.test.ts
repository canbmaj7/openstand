import { BasicMIDI } from 'spessasynth_core'
import { expect, test } from 'vitest'
import { arrange, CHANNELS } from '../src/engine/arrange'
import { drumSolo } from '../src/engine/drumSolo'
import { planFills } from '../src/engine/fills'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { DRUM_NOTES } from '../src/styles/drums'
import { getStyle, STYLES } from '../src/styles'

const tune = chartFromMeasures({ title: 'Form', style: 'medium-swing', key: 0, bpm: 120 }, Array.from({ length: 32 }, () => ['C7']))
tune.bars[0].section = 'A'
tune.bars[16].section = 'Bridge'
tune.bars[24].section = 'A'

const often = <T>(make: () => T) => Array.from({ length: 80 }, make)
const { bars } = buildTimeline(tune, 0, 3, { countIn: 'off' })

test('fills come only where a phrase ends, and more of them as the band gets going', () => {
  const plan = (energy: number, loopBars?: number) => often(() => [...planFills(tune, bars, { family: 'jazz', swing: 0.66, energyAt: () => energy, loopBars }).keys()]).flat()
  expect(new Set(plan(0.5).map((b) => b.measure))).toEqual(new Set([15, 23, 31]))
  expect(plan(1).length).toBeGreaterThan(plan(0).length * 1.3)
  expect(plan(1, 4)).toEqual([])
})

test('a fill stays inside its bar', () => {
  for (const family of ['jazz', 'pop'] as const) {
    for (const plan of often(() => planFills(tune, bars, { family, swing: 0.66, energyAt: () => Math.random() }))) {
      for (const fill of plan.values()) if (fill !== 'own') for (const [at] of fill.hits) expect(at >= fill.from && at < 4).toBe(true)
    }
  }
})

test('a drum solo stays in its bars, keeps the hi-hat going and leaves room', () => {
  const turn = bars.slice(0, 4)
  for (const swing of [0.5, 0.66]) {
    for (const solo of often(() => drumSolo(turn, swing))) {
      expect(solo.length).toBe(4)
      solo.forEach((hits, i) => {
        expect(hits.every(([at]) => at >= 0 && at < turn[i].beats)).toBe(true)
        expect(hits.filter(([, drum]) => drum === 'hhPedal').map(([at]) => at)).toEqual([1, 3])
      })
      expect(solo[0].some(([, drum]) => drum === 'crash')).toBe(true)
    }
  }
})

test('trading with the drummer: tune, player and drummer in turns, tune', () => {
  const twelve = chartFromMeasures({ title: 'Blues', style: 'medium-swing', key: 5, bpm: 120 }, Array.from({ length: 12 }, () => ['F7']))
  const turns = buildTimeline(twelve, 0, 4, { trade: 4, tradeWith: 'drums' }).bars.filter((b) => b.measure >= 0).map((b) => (b.drumSolo ? 'D' : 'b')).join('')
  expect(turns).toBe('b'.repeat(12) + 'bbbbDDDD'.repeat(3) + 'b'.repeat(12))
  for (const style of STYLES) {
    const { midi, timeline } = arrange(twelve, style, 0, 3, { trade: 4, tradeWith: 'drums' })
    const solo = timeline.bars.filter((b) => b.drumSolo)
    const hasDrummer = style.drums.grooves.middle.some((g) => g.hits.length > 0)
    expect(solo.length > 0, style.id).toBe(hasDrummer)
    const events = BasicMIDI.fromArrayBuffer(midi.slice().buffer as ArrayBuffer).tracks.flatMap((t) => t.events).filter((e) => (e.statusByte & 0xf0) === 0x90 && e.data[1] > 0)
    const inside = (tick: number) => solo.some((b) => tick >= (b.start + 0.1) * 480 && tick < (b.start + b.beats - 0.6) * 480)
    for (const channel of [CHANNELS.bass, CHANNELS.comp]) expect(events.filter((e) => (e.statusByte & 0xf) === channel && inside(e.ticks)).length, style.id).toBe(0)
    if (hasDrummer) expect(events.some((e) => (e.statusByte & 0xf) === CHANNELS.drums && e.data[0] === DRUM_NOTES.snare && inside(e.ticks)), style.id).toBe(true)
  }
})

test('fills are heard in a performance, on the toms', () => {
  const toms = Array.from({ length: 12 }, () => arrange(tune, getStyle('pop-rock'), 0, 2)).filter(({ midi }) =>
    BasicMIDI.fromArrayBuffer(midi.slice().buffer as ArrayBuffer).tracks.flatMap((t) => t.events).some((e) => (e.statusByte & 0xf0) === 0x90 && (e.statusByte & 0xf) === 9 && e.data[0] === DRUM_NOTES.tomLow),
  )
  expect(toms.length).toBeGreaterThan(5)
})
