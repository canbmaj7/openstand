import { describe, expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { generateBass } from '../src/engine/bass'
import { generateClicks } from '../src/engine/click'
import { generateComp } from '../src/engine/comp'
import { generateDrums } from '../src/engine/drums'
import { PPQ, type NoteEvent } from '../src/engine/events'
import { buildTimeline, type BarLength } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { setBarTime } from '../src/music/edit'
import { getStyle } from '../src/styles'
import { positionAt } from '../src/ui/playbackPosition'
import { backingTrack } from '../packages/engine/src/index'

const blues4 = chartFromMeasures({ title: 'Short Blues', style: 'medium-swing', key: 5, bpm: 140 }, [
  ['F7'],
  ['Bb7'],
  ['F7', 'C-7'],
  ['F7'],
])

function playedBeats(tl: ReturnType<typeof buildTimeline>): number {
  const ending = tl.bars.find((b) => b.measure === -1)?.beats ?? 0
  return tl.totalBeats - tl.countIn - ending
}

function assertEventsWithinBars(events: NoteEvent[], tl: ReturnType<typeof buildTimeline>) {
  const maxTick = tl.totalBeats * PPQ + 20
  for (const e of events) {
    expect(e.tick).toBeGreaterThanOrEqual(0)
    expect(e.tick).toBeLessThanOrEqual(maxTick)
    expect(e.duration).toBeGreaterThan(0)
  }
}

describe('timeline barLength', () => {
  test('normal matches omitted barLength identically', () => {
    const omitted = buildTimeline(blues4, 0, 2)
    const normal = buildTimeline(blues4, 0, 2, { barLength: 'normal' })
    expect(normal).toEqual(omitted)
  })

  test('double doubles totalBeats (with countIn off and no ending scaling), emits 2 played Bars per written bar, and keeps measure mapping', () => {
    const normal = buildTimeline(blues4, 0, 1, { countIn: 'off' })
    const doubled = buildTimeline(blues4, 0, 1, { countIn: 'off', barLength: 'double' })

    expect(doubled.countIn).toBe(0)
    // Played body beats double (16 -> 32); ending stays 4 beats
    expect(playedBeats(doubled)).toBe(playedBeats(normal) * 2)
    expect(doubled.totalBeats).toBe(32 + 4)

    const bodyBars = doubled.bars.filter((b) => b.measure >= 0)
    expect(bodyBars.map((b) => b.measure)).toEqual([0, 0, 1, 1, 2, 2, 3, 3])
    expect(bodyBars.every((b) => b.beats === 4)).toBe(true)
    expect(bodyBars.map((b) => b.isFirst)).toEqual([true, false, false, false, false, false, false, false])
    expect(bodyBars.map((b) => b.isLast)).toEqual([false, false, false, false, false, false, false, true])

    // Chords in bar 2 (F7 2 beats, C-7 2 beats) stretch x2 to 4 beats each across the two played Bars
    const bar2Slots = doubled.slots.filter((s) => s.measure === 2)
    expect(bar2Slots.map((s) => [s.start, s.beats])).toEqual([
      [16, 4],
      [20, 4],
    ])
    // Single-chord bar 0 splits cleanly into two 4-beat slots at the midpoint
    const bar0Slots = doubled.slots.filter((s) => s.measure === 0)
    expect(bar0Slots.map((s) => [s.start, s.beats])).toEqual([
      [0, 4],
      [4, 4],
    ])
  })

  test('double splits chords that cross the midpoint between the two played Bars', () => {
    const splitChart = {
      ...blues4,
      bars: [{ cells: 4, chords: [{ symbol: 'F7', beats: 3 }, { symbol: 'C7', beats: 1 }] }],
    }
    const tl = buildTimeline(splitChart, 0, 1, { countIn: 'off', barLength: 'double' })
    const slots = tl.slots.filter((s) => s.measure === 0)
    expect(slots.map((s) => [s.start, s.beats, s.chord.root])).toEqual([
      [0, 4, 5],
      [4, 2, 5],
      [6, 2, 0],
    ])
  })

  test('half halves played beats, combines pairs of same-meter bars, and maps slots and positionAt to written bars', () => {
    const normal = buildTimeline(blues4, 0, 1)
    const halved = buildTimeline(blues4, 0, 1, { barLength: 'half' })

    // Count-in stays based on original meter
    expect(halved.countIn).toBe(normal.countIn)
    expect(halved.clicks).toEqual(normal.clicks)
    expect(playedBeats(halved)).toBe(playedBeats(normal) * 0.5)

    // 4 written 4/4 bars -> 2 combined 4-beat played Bars (+ ending)
    const bodyBars = halved.bars.filter((b) => b.measure >= 0)
    expect(bodyBars).toHaveLength(2)
    expect(bodyBars.map((b) => [b.start, b.beats, b.measure, b.isFirst, b.isLast])).toEqual([
      [8, 4, 0, true, false],
      [12, 4, 2, false, true],
    ])

    expect(halved.slots.filter((s) => s.measure >= 0).map((s) => [s.measure, s.start, s.beats])).toEqual([
      [0, 8, 2],
      [1, 10, 2],
      [2, 12, 1],
      [2, 13, 1],
      [3, 14, 2],
    ])

    // positionAt tracks each written bar within a paired played Bar
    expect(positionAt(halved, 8.5)).toMatchObject({ measure: 0, beatInBar: 0.5, barBeats: 2 })
    expect(positionAt(halved, 10.5)).toMatchObject({ measure: 1, beatInBar: 0.5, barBeats: 2 })
    expect(positionAt(halved, 13.5)).toMatchObject({ measure: 2, beatInBar: 1.5, barBeats: 2 })
    expect(positionAt(halved, 14.5)).toMatchObject({ measure: 3, beatInBar: 0.5, barBeats: 2 })
  })

  test('half handles odd bar counts by leaving the trailing bar as a half-length played Bar', () => {
    const odd5 = chartFromMeasures({ title: 'Odd 5', style: 'medium-swing', key: 0, bpm: 120 }, [
      ['C^7'],
      ['A-7'],
      ['D-7'],
      ['G7'],
      ['C^7'],
    ])
    const tl = buildTimeline(odd5, 0, 1, { countIn: 'off', barLength: 'half' })
    const bodyBars = tl.bars.filter((b) => b.measure >= 0)
    expect(bodyBars.map((b) => [b.start, b.beats, b.measure, b.isFirst, b.isLast])).toEqual([
      [0, 4, 0, true, false],
      [4, 4, 2, false, false],
      [8, 2, 4, false, true],
    ])
    expect(playedBeats(tl)).toBe(10)
    const { midi } = arrange(odd5, getStyle('medium-swing'), 0, 1, { barLength: 'half' })
    expect(midi.length).toBeGreaterThan(100)
  })

  test('half does not merge across meter changes and leaves pre-change odd bar at half length', () => {
    const base = chartFromMeasures({ title: 'Meter Shift', style: 'medium-swing', key: 0, bpm: 120 }, [
      ['C^7'],
      ['F^7'],
      ['G7'],
      ['C^7'],
    ])
    const mixed = setBarTime(base, 3, [3, 4], true)
    const tl = buildTimeline(mixed, 0, 1, { countIn: 'off', barLength: 'half' })
    const bodyBars = tl.bars.filter((b) => b.measure >= 0)

    // Bars 0+1 pair into 4/4 (4 beats), bar 2 stands alone before 3/4 (2 beats), bar 3 is 3/4 halved (1.5 beats)
    expect(bodyBars.map((b) => [b.start, b.beats, b.measure])).toEqual([
      [0, 4, 0],
      [4, 2, 2],
      [6, 1.5, 3],
    ])
    expect(tl.slots.filter((s) => s.measure === 3)[0]).toMatchObject({ start: 6, beats: 1.5 })
    const { midi } = arrange(mixed, getStyle('medium-swing'), 0, 1, { barLength: 'half' })
    expect(midi.length).toBeGreaterThan(100)
  })

  test('works cleanly in 3/4, 6/8, and grouped 7/8 meters for half and double', () => {
    const threeFour = chartFromMeasures({ title: 'Waltz', style: 'jazz-waltz', key: 0, bpm: 160, time: [3, 4] }, [
      ['C^7'],
      ['A-7'],
      ['D-7'],
    ])
    const sixEight = chartFromMeasures({ title: 'Six Eight', style: 'pop-rock', key: 0, bpm: 100, time: [6, 8] }, [
      ['C^7'],
      ['G7'],
      ['C^7'],
    ])
    const sevenEight = chartFromMeasures({ title: 'Seven Eight', style: 'reggae', key: 2, bpm: 180, time: [7, 8] }, [
      ['D-'],
      ['A7'],
      ['D-'],
    ])

    for (const [chart, styleId] of [
      [threeFour, 'jazz-waltz'],
      [sixEight, 'pop-rock'],
      [sevenEight, 'reggae'],
    ] as const) {
      const style = getStyle(styleId)
      const normalBeats = playedBeats(buildTimeline(chart, 0, 1))
      for (const barLength of ['half', 'double'] as BarLength[]) {
        const tl = buildTimeline(chart, 0, 1, { barLength })
        expect(playedBeats(tl)).toBeCloseTo(normalBeats * (barLength === 'half' ? 0.5 : 2), 6)
        const { midi } = arrange(chart, style, 0, 1, { barLength }, undefined, { click: true })
        expect(midi.length).toBeGreaterThan(100)
        assertEventsWithinBars(generateDrums(tl.bars, style.drums, style.swing, tl.clicks, style.drums, style.family), tl)
        assertEventsWithinBars(generateBass(tl.slots, style.bass, style.swing, style.bass, style.family), tl)
        assertEventsWithinBars(generateComp(tl.slots, style.comp, style.swing, tl.countIn, style.comp, style.family), tl)
        assertEventsWithinBars(generateClicks(tl), tl)
      }
    }
  })

  test('combines with loop and keyEvery across choruses', () => {
    const loopedHalf = buildTimeline(blues4, 0, 2, { loop: [1, 2], barLength: 'half', countIn: 'off' })
    expect(loopedHalf.bars.filter((b) => b.measure >= 0).map((b) => [b.measure, b.chorus, b.beats])).toEqual([
      [1, 0, 4],
      [1, 1, 4],
    ])
    expect(loopedHalf.slots.filter((s) => s.measure >= 0).map((s) => [s.measure, s.chorus, s.beats])).toEqual([
      [1, 0, 2],
      [2, 0, 1],
      [2, 0, 1],
      [1, 1, 2],
      [2, 1, 1],
      [2, 1, 1],
    ])

    const keyDouble = buildTimeline(blues4, 0, 4, { keyStep: 5, keyEvery: 2, barLength: 'double', countIn: 'off' })
    const bar0Roots = [0, 1, 2, 3].map((c) => keyDouble.slots.find((s) => s.chorus === c && s.measure === 0)!.chord.root)
    // Key of F (5) for choruses 0-1, Bb (10) for choruses 2-3
    expect(bar0Roots).toEqual([5, 5, 10, 10])
    expect(playedBeats(keyDouble)).toBe(4 * 16 * 2)
  })

  test('@openstand/engine backingTrack forwards barLength', () => {
    const normal = backingTrack({ chart: blues4, choruses: 1 })
    const doubled = backingTrack({ chart: blues4, choruses: 1, practice: { barLength: 'double' } })
    expect(playedBeats(doubled.timeline)).toBe(playedBeats(normal.timeline) * 2)
  })
})
