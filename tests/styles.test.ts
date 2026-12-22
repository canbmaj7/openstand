import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { generateDrums } from '../src/engine/drums'
import { toTicks } from '../src/engine/events'
import { DRUM_NOTES } from '../src/styles/drums'
import { buildTimeline } from '../src/engine/timeline'
import { mapStyle } from '../src/formats/ireal'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle, STYLES } from '../src/styles'

const waltz = chartFromMeasures({ title: 'W', style: 'jazz-waltz', key: 0, bpm: 150, time: [3, 4] }, [
  ['D-7'],
  ['G7'],
  ['C^7'],
  ['A7', 'Ab7'],
])

describe('styles', () => {
  test('every style has a unique id and a 4/4 or 3/4 pattern set', () => {
    expect(new Set(STYLES.map((s) => s.id)).size).toBe(STYLES.length)
    for (const style of STYLES) {
      const comp = style.comp.rhythms
      expect(comp['4'] ?? comp['3'], style.id).toBeDefined()
    }
  })

  test('up-tempo swing is a fast, flatter variant with quarter-note bass and silent bars', () => {
    const style = getStyle('up-tempo-swing')
    expect(style.id).toBe('up-tempo-swing')
    expect(style.tempo).toEqual({ default: 260, min: 200, max: 340 })
    expect(style.swing).toBeGreaterThan(0.5)
    expect(style.swing).toBeLessThan(getStyle('medium-swing').swing)
    expect(style.bass.mode).toBe('pattern')
    if (style.bass.mode === 'pattern') {
      for (const pattern of style.bass.patterns['4'] ?? []) {
        expect(pattern.every((n) => n.dur === 1), 'quarter notes').toBe(true)
        expect(pattern.reduce((sum, n) => sum + n.dur, 0), 'fills the bar').toBe(4)
      }
    }
    expect(style.comp.rhythms['4'], 'silent bar option').toContainEqual([])
  })

  test('iReal Pro style names map to the closest style', () => {
    expect(mapStyle('Waltz', [3, 4])).toBe('jazz-waltz')
    expect(mapStyle('Medium Swing', [3, 4])).toBe('jazz-waltz')
    expect(mapStyle('Medium Swing')).toBe('medium-swing')
    expect(mapStyle('Up Tempo Swing')).toBe('up-tempo-swing')
    expect(mapStyle('Samba')).toBe('samba')
    expect(mapStyle('Bossa Nova')).toBe('bossa-nova')
    expect(mapStyle('Bolero')).toBe('bolero')
    expect(mapStyle('Tango')).toBe('tango')
    expect(mapStyle('Gypsy Jazz')).toBe('gypsy-jazz')
    expect(mapStyle('Afro')).toBe('afro-cuban')
    expect(mapStyle('Afro', [6, 8])).toBe('afro-cuban')
    expect(mapStyle('Latin')).toBe('latin-jazz')
    expect(mapStyle('Mambo')).toBe('afro-cuban')
    expect(mapStyle('Cha Cha')).toBe('cha-cha')
    expect(mapStyle('Salsa')).toBe('afro-cuban')
    expect(mapStyle('Montuno')).toBe('son-montuno-2-3')
    expect(mapStyle('Rumba')).toBe('afro-cuban')
    expect(mapStyle('Son')).toBe('son-montuno-2-3')
    expect(mapStyle('Funk')).toBe('funk')
    expect(mapStyle('Soul')).toBe('soul')
    expect(mapStyle('Soul Ballad')).toBe('slow-rock')
    expect(mapStyle('Medium Shuffle')).toBe('shuffle')
    expect(mapStyle('Slow Blues')).toBe('slow-blues')
    expect(mapStyle('Rock Pop')).toBe('pop-rock')
    expect(mapStyle('Ballad')).toBe('ballad')
    expect(mapStyle('Reggae')).toBe('reggae')
    expect(mapStyle('Country')).toBe('country')
    expect(mapStyle('Bluegrass')).toBe('bluegrass')
    expect(mapStyle('Folk')).toBe('country')
    expect(mapStyle('Country Waltz', [3, 4])).toBe('country')
    expect(mapStyle('Country Ballad')).toBe('slow-rock')
  })

  test('a waltz counts in "1 . . | 1 2 3" and keeps its bars three beats long', () => {
    const timeline = buildTimeline(waltz, 0, 1)
    expect(timeline.countIn).toBe(6)
    expect(timeline.clicks.map((c) => c.count)).toEqual([1, 1, 2, 3])
    expect(timeline.bars.slice(0, 4).map((b) => b.start)).toEqual([6, 9, 12, 15])
    expect(timeline.slots.filter((s) => s.measure === 3).map((s) => s.beats)).toEqual([2, 1])
  })

  test('every style arranges a waltz and a 4/4 tune', () => {
    const fourFour = chartFromMeasures({ title: 'F', style: 'funk', key: 7, bpm: 100 }, [['G7'], ['C7', 'C#o7'], ['G7/D'], ['D7']])
    for (const style of STYLES) {
      for (const chart of [waltz, fourFour]) {
        expect(arrange(chart, style, 0, 2).midi.length, style.id).toBeGreaterThan(200)
      }
    }
  })

  test('waltz drums play one groove bar per three-beat bar', () => {
    const timeline = buildTimeline(waltz, 0, 2)
    const style = getStyle('jazz-waltz')
    const events = generateDrums(timeline.bars, style.drums, style.swing, timeline.clicks)
    const ride = events.filter((e) => e.note === DRUM_NOTES.ride).map((e) => e.tick / toTicks(1))
    // Middle bars (not the first or last of the form) carry exactly four ride strokes: 1, 2, 2&, 3
    for (const bar of timeline.bars.filter((b) => b.measure > 0 && !b.isLast)) {
      const inBar = ride.filter((beat) => beat >= bar.start - 0.1 && beat < bar.start + bar.beats - 0.1)
      expect(inBar, `bar at ${bar.start}`).toHaveLength(4)
    }
  })
})

describe('warm-up', () => {
  test('every style has a warm-up file that selects its instruments', async () => {
    const { warmUpMidi } = await import('../src/engine/warmup')
    for (const style of STYLES) {
      const midi = warmUpMidi(style)
      const hasProgram = (channel: number, program: number) =>
        midi.some((b, i) => b === (0xc0 | channel) && midi[i + 1] === program)
      expect(hasProgram(0, style.bass.program), style.id).toBe(true)
      expect(hasProgram(1, style.comp.program), style.id).toBe(true)
      expect(hasProgram(9, style.drums.kit), style.id).toBe(true)
    }
  })
})
