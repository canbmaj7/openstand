import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { steadyGrips } from '../src/engine/bossaGuitar'
import { generateComp } from '../src/engine/comp'
import { generateDrums } from '../src/engine/drums'
import { planPhrases } from '../src/engine/phrases'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures, type TimeSignature } from '../src/music/chart'
import { getStyle, STYLES } from '../src/styles'
import { DRUM_NOTES } from '../src/styles/drums'

const chart = (measures: string[][], time: TimeSignature = [4, 4], style = 'bossa-nova') =>
  chartFromMeasures({ title: 'T', style, key: 0, bpm: 130, time }, measures)
const tune = chart([['F^7'], ['F^7'], ['G7'], ['G7'], ['G-7'], ['Gb7'], ['F^7'], ['D-7', 'G7/F']])
const beat = (tick: number) => Math.round((tick / 480) * 2) / 2

describe('the steady bossa guitar', () => {
  const guitar = (options = {}) => {
    const { timeline, band } = arrange(tune, getStyle('bossa-nova'), 0, 3, { build: undefined, ...options })
    return { timeline, notes: band.filter((e) => e.channel === 1) }
  }

  test('plays the same two bars and one grip a chord, with the thumb on one and three', () => {
    const { timeline, notes } = guitar()
    const grips = new Map<string, Set<string>>()
    for (const slot of timeline.slots.filter((s) => s.measure >= 0)) {
      const mine = notes.filter((e) => beat(e.tick) >= slot.start && beat(e.tick) < slot.start + slot.beats)
      const at = new Map<number, number[]>()
      for (const e of mine) at.set(beat(e.tick) - slot.barStart!, [...(at.get(beat(e.tick) - slot.barStart!) ?? []), e.note])
      const chords = [...at].filter(([, n]) => n.length > 2)
      if (slot.beats === 4) {
        expect(chords.map(([b]) => b).sort()).toEqual(slot.measure % 2 ? [1, 2.5] : [0, 1.5, 3])
        expect(at.has(0) && at.has(2)).toBe(true)
      }
      const key = `${slot.chord.root} ${slot.chord.suffix}`
      // the fingers are the three notes on top
      for (const [, n] of chords) grips.set(key, (grips.get(key) ?? new Set()).add([...n].sort((a, b) => a - b).slice(-3).join()))
    }
    for (const [key, shapes] of grips) expect([key, shapes.size]).toEqual([key, 1])
  })

  test('its thumb is under its fingers, on the bass the chord asks for', () => {
    for (const root of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']) {
      const slots = buildTimeline(chart(['^7', '7', '-7', 'h7', 'o7', '6', '7b9', '', '5', 'sus'].map((q) => [root + q])), 0, 1).slots
      const grips = [...steadyGrips(slots).values()]
      grips.forEach(({ bass, fifth, fingers }) => {
        expect(fingers.length).toBeGreaterThan(1)
        expect(bass).toBeGreaterThanOrEqual(40)
        expect(Math.max(bass, fifth), `${root} ${bass} ${fifth} ${fingers}`).toBeLessThan(fingers[0])
        expect(Math.max(...fingers)).toBeLessThan(77)
      })
    }
  })

  test('is free again when asked, or when it plays less or more', () => {
    const shapes = (options: object) => new Set(guitar(options).notes.map((e) => e.note)).size
    expect(shapes({ bossaGuitar: 'free' })).toBeGreaterThan(0)
    const strokes = (options: object) => new Set(guitar(options).notes.map((e) => beat(e.tick))).size
    expect(strokes({ comping: 'sparse' })).toBeLessThan(strokes({ comping: 'busy' }))
  })
})

test('no chord hangs in the air for long in a style that comps in phrases', () => {
  for (const style of STYLES.filter((s) => s.comp.phrases?.['4'])) {
    const bpm = style.tempo.default
    const { slots, countIn } = buildTimeline(chart(Array.from({ length: 32 }, () => ['C^7'])), 0, 12)
    const played = slots.filter((s) => s.measure >= 0)
    const hits = [...new Set(generateComp(played, style.comp, style.swing, countIn, undefined, style.family, undefined, false, undefined, false, [], bpm).map((e) => beat(e.tick)))]
    const gaps = hits.slice(1).map((h, i) => h - hits[i])
    expect(Math.max(...gaps), style.id).toBeLessThanOrEqual(Math.max(4, Math.min(9, bpm / 10)) + 5)
  }
})

test('bars of two beats share a phrase and a groove two by two', () => {
  const two = buildTimeline(chart(Array.from({ length: 8 }, () => ['C']), [2, 4]), 0, 1)
  const bossa = getStyle('bossa-nova')
  const slots = two.slots.filter((s) => s.measure >= 0)
  const planned = planPhrases(slots, () => ({ ...bossa.comp, phrases: { '4': [bossa.comp.steady!] } }))
  expect(slots.map((s) => planned.get(s)!.map(([at]) => at)).slice(0, 4)).toEqual([[0], [-0.5, 1], [1], [0.5]])
  const drums = generateDrums(two.bars, bossa.drums, 0.5, [])
  const clave = [...new Set(drums.filter((e) => e.note === DRUM_NOTES.sidestick).map((e) => beat(e.tick) - two.countIn))].filter((b) => b < 8 && b !== 7.5)
  expect(clave).toEqual([0, 1.5, 3, 5, 6.5])
})

test('a straight drummer keeps one beat for a section', () => {
  const { bars } = buildTimeline(chart(Array.from({ length: 32 }, () => ['C']), [4, 4], 'funk'), 0, 4)
  for (const style of STYLES.filter((s) => s.family === 'funk' || s.family === 'pop')) {
    const { drums, swing, family } = style
    const kicks = generateDrums(bars, drums, swing, [], drums, family).filter((e) => e.note === DRUM_NOTES.kick)
    const bar = (i: number) => kicks.filter((e) => Math.floor(Math.round(e.tick / 40) / 48) === bars[i].start / 4).map((e) => Math.round(e.tick / 40) % 48)
    // bars 3 to 6 of a section of eight: the pair comes round the same, away from openings and endings
    for (let i = 10; i < 24; i += 8) expect(bar(i), style.id).toEqual(bar(i + 2))
  }
})
