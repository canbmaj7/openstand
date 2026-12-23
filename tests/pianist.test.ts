import { describe, expect, test } from 'vitest'
import { generateBass } from '../src/engine/bass'
import { generateComp } from '../src/engine/comp'
import { handPositions, voiceLine } from '../src/engine/pianist'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { chordTones, parseChord } from '../src/music/chords'
import { getStyle } from '../src/styles'
import { headDrums } from '../src/styles/headDrums'

const TUNE = [['C-7'], ['F7'], ['Bb^7'], ['Eb^7'], ['Ah7'], ['D7b9'], ['G-6'], ['G-6']]
const chart = chartFromMeasures({ title: 'T', style: 'medium-swing', key: 7, bpm: 140 }, [...TUNE, ...TUNE, ...TUNE, ...TUNE])
const swing = getStyle('medium-swing')

describe('the pianist', () => {
  test('every position has the third and the seventh, lies above the bass and sounds clean', () => {
    for (const root of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])
      for (const quality of ['^7', '6', '-7', '-6', 'h7', 'o7', '7', '13', '7b9', '7#9', '7alt', '7sus']) {
        const chord = parseChord(root + quality)!
        const positions = handPositions(chord)
        expect(positions.length, root + quality).toBeGreaterThan(2)
        const [, third, , seventh] = chordTones(chord)
        for (const notes of positions) {
          const heard = notes.map((n) => (n - chord.root + 120) % 12)
          expect(heard).toContain(third)
          expect(heard).toContain(seventh)
          expect(notes[0]).toBeGreaterThanOrEqual(52)
          expect(notes.at(-1)!).toBeLessThanOrEqual(76)
          for (const a of notes) for (const b of notes) expect(b - a, `${root + quality} ${notes}`).not.toBe(13)
        }
      }
  })

  test('the top voice is a line: it moves, mostly by small steps', () => {
    const strokes = Array.from({ length: 200 }, (_, i) => ({ at: i * 2, chord: parseChord(TUNE[(i >> 1) % 8][0])!, phrase: i >> 3 }))
    const tops = voiceLine(strokes).map((n) => n.at(-1)!)
    const steps = tops.slice(1).map((n, i) => Math.abs(n - tops[i]))
    expect(tops).toHaveLength(200)
    expect(Math.max(...steps)).toBeLessThanOrEqual(7)
    expect(steps.filter((s) => s === 0).length / steps.length).toBeLessThan(0.4)
    expect(steps.reduce((a, b) => a + b, 0) / steps.length).toBeLessThan(3)
  })

  test('chords stay out of the bass register, ring, and never overlap the next one', () => {
    const timeline = buildTimeline(chart, 0, 2)
    const slots = timeline.slots.filter((s) => s.measure >= 0)
    const comp = generateComp(slots, swing.comp, swing.swing, timeline.countIn, swing.comp, 'jazz')
    expect(Math.min(...comp.map((e) => e.note))).toBeGreaterThanOrEqual(52)
    const starts = [...new Set(comp.map((e) => e.tick))].sort((a, b) => a - b)
    for (const e of comp) {
      const next = starts.find((t) => t > e.tick + 24)
      if (next) expect(e.tick + e.duration).toBeLessThanOrEqual(next + 24)
    }
    const lengths = comp.map((e) => e.duration).sort((a, b) => a - b)
    expect(lengths[lengths.length >> 1]).toBeGreaterThan(300)
  })
})

test('the walking bass breathes: its touch varies and it stays on the beat', () => {
  const timeline = buildTimeline(chart, 0, 2)
  const bass = generateBass(timeline.slots.filter((s) => s.measure >= 0), swing.bass, swing.swing, swing.bass, 'jazz')
  const onBeat = bass.filter((e) => Math.min(e.tick % 480, 480 - (e.tick % 480)) <= 9)
  expect(onBeat.length).toBeGreaterThanOrEqual(256)
  const velocities = bass.map((e) => e.velocity)
  expect(Math.max(...velocities) - Math.min(...velocities)).toBeGreaterThan(20)
})

test('under the tune the drummer plays the hi-hat; a drummer who has no ride keeps the part', () => {
  const drums = headDrums(swing)!
  for (const groove of drums.grooves.middle) {
    const names = groove.hits.map(([, drum]) => drum)
    expect(names).toContain('hhClosed')
    expect(names).not.toContain('ride')
  }
  expect(headDrums(getStyle('bossa-nova'))).toBeUndefined()
})
