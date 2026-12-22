import { BasicMIDI } from 'spessasynth_core'
import { expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { toTicks } from '../src/engine/events'
import { silentSpans } from '../src/engine/silence'
import { buildTimeline } from '../src/engine/timeline'
import { parseSession } from '../src/formats/session'
import { makeBackup, parseBackup } from '../src/formats/backup'
import { mergeTuneNotes, parseTuneNotes } from '../src/library/tuneNotes'
import { chartFromMeasures } from '../src/music/chart'
import { chorusBpm } from '../src/music/practice'
import { STYLES } from '../src/styles'

const noteStarts = (midi: Uint8Array) =>
  BasicMIDI.fromArrayBuffer(midi.slice().buffer as ArrayBuffer).tracks
    .flatMap((t) => t.events)
    .filter((e) => (e.statusByte & 0xf0) === 0x90 && e.data[1] > 0)
    .map((e) => e.ticks)

const chart = chartFromMeasures({ title: 'Eight', style: 'medium-swing', key: 0, bpm: 120 }, Array.from({ length: 8 }, (_, i) => [i % 2 ? 'G7' : 'C^7']))
const played = (options: Parameters<typeof buildTimeline>[3], choruses = 2) =>
  buildTimeline(chart, 0, choruses, options).bars.filter((b) => b.measure >= 0 && !b.intro)

test('silent bars are the last of each four, or four of each eight', () => {
  const silent = (n: 1 | 2 | 4) => played({ silent: n }, 1).map((b) => (b.silent ? '-' : 'x')).join('')
  expect(silent(1)).toBe('xxx-xxx-')
  expect(silent(2)).toBe('xx--xx--')
  expect(silent(4)).toBe('xxxx----')
})

test('nobody plays in a silent bar, the click included, in every style', () => {
  for (const style of STYLES) {
    const { midi, timeline } = arrange(chart, style, 0, 2, { silent: 2, pad: 'strings' }, 120, { click: true })
    const spans = silentSpans(timeline.bars)
    expect(spans).toHaveLength(8)
    expect(noteStarts(midi).filter((tick) => spans.some((s) => tick >= s.silent && tick < s.end)), style.id).toEqual([])
  }
})

test('the band is back after it, and plays the last bar', () => {
  const { midi, timeline } = arrange(chart, STYLES[0], 0, 1, { silent: 1 }, 120)
  const after = toTicks(timeline.bars[4].start)
  expect(noteStarts(midi).some((t) => Math.abs(t - after) < 30)).toBe(true)
})

test('twos and whole choruses are traded', () => {
  const turns = (trade: 2 | 'chorus') => played({ trade }).map((b) => (b.solo ? 'P' : 'b')).join('')
  expect(turns(2)).toBe('bbPPbbPPbbPPbbPP')
  expect(turns('chorus')).toBe('bbbbbbbbPPPPPPPP')
})

test('speeding up stops at the chosen tempo, but never below where it began', () => {
  expect([0, 1, 2, 3, 9].map((c) => chorusBpm(120, 10, 1, c, undefined, 145))).toEqual([120, 130, 140, 145, 145])
  expect(chorusBpm(120, 10, 1, 3, undefined, 100)).toBe(120)
})

test('a session link brings them along and nothing out of range', () => {
  expect(parseSession({ practice: { trade: 'chorus', silent: 2, rampTop: 200 } }, 8)?.practice).toMatchObject({ trade: 'chorus', silent: 2, rampTop: 200 })
  expect(parseSession({ practice: { trade: 3, silent: 3, rampTop: 900 } }, 8)?.practice).toEqual({})
})

test('notes go through a backup, and those written here stay', () => {
  const text = makeBackup([], [], [], undefined, { notes: { a: 'old', b: 'other' } })
  const notes = parseBackup(text).notes!
  expect(mergeTuneNotes({ x: 'mine' }, notes, new Map([['a', 'x']]))).toEqual({ x: 'mine', b: 'other' })
  expect(parseTuneNotes('{"a":1,"b":" ","c":"ok"}')).toEqual({ c: 'ok' })
  expect(parseTuneNotes('nonsense')).toEqual({})
})

test('the tempo can go down each chorus, to a floor', () => {
  expect([0, 1, 2, 3, 9].map((c) => chorusBpm(120, -10, 1, c, undefined, 95))).toEqual([120, 110, 100, 95, 95])
  expect(chorusBpm(120, -10, 1, 2, undefined, 200)).toBe(120)
  const { midi } = arrange(chart, STYLES[0], 0, 3, {}, 120, { ramp: { bpm: -10, every: 1, top: 105 } })
  const tempos = BasicMIDI.fromArrayBuffer(midi.slice().buffer as ArrayBuffer).tempoChanges.map((c) => Math.round(c.tempo))
  expect(tempos).toEqual(expect.arrayContaining([120, 110, 105]))
  expect(parseSession({ practice: { ramp: -6 } }, 8)?.practice.ramp).toBe(-6)
})
