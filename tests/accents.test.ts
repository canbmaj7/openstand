import { describe, expect, test } from 'vitest'
import { catchAccents, melodyAccents } from '../src/engine/accents'
import { generateComp } from '../src/engine/comp'
import { toTicks } from '../src/engine/events'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle } from '../src/styles'
import type { CompHit } from '../src/styles/types'

const chart = chartFromMeasures({ title: 'T', style: 'medium-swing', key: 0, bpm: 120, time: [4, 4] }, Array.from({ length: 16 }, (_, i) => [i % 2 ? 'G7' : 'D-7']))
const timeline = buildTimeline(chart, 0, 4)
const slots = timeline.slots.filter((s) => s.measure >= 0)

describe('melody accents', () => {
  test('are notes between the beats that are held or left alone', () => {
    const notes = [
      { at: 0, end: 0.5 }, // on the beat
      { at: 0.5, end: 1 }, // passing by
      { at: 1, end: 1.5 },
      { at: 1.5, end: 3 }, // held
      { at: 3.5, end: 3.8 }, // short, with a rest after it
    ]
    expect(melodyAccents(notes).map((a) => a.at)).toEqual([1.5, 3.5])
  })

  test('take the nearest chord with them, and every chord is still heard', () => {
    const [a, b] = slots
    const at = (beat: number) => [{ at: a.start + beat, beats: 1 }]
    const run = (first: CompHit[], second: CompHit[], beat: number) => {
      const plan = new Map([[a, first], [b, second]])
      catchAccents(plan, at(beat), () => 80, 1)
      return [plan.get(a)!.map(([p]) => p), plan.get(b)!.map(([p]) => p)]
    }
    expect(run([[0, 1], [2, 1]], [[0, 1]], 1.5)).toEqual([[0, 1.5], [0]])
    // Just before the change it is the coming chord, not struck again on its beat
    expect(run([[0, 1]], [[0, 1], [2, 1]], 3.5)).toEqual([[0], [-0.5, 2]])
    expect(run([[3, 0.9]], [[0, 1]], 3.5)).toEqual([[3], [-0.5]])
  })

  test('are caught often in a whole tune, with few more chords', () => {
    const accents = slots.map((s) => ({ at: s.start + 1.5, beats: 1.5 }))
    const { comp, swing } = getStyle('medium-swing')
    const strokes = (list: typeof accents) => {
      const events = generateComp(slots, comp, swing, timeline.countIn, comp, 'jazz', undefined, false, undefined, false, list)
      return events.map((e) => e.tick).filter((t, i, all) => !i || t - all[i - 1] > toTicks(0.15))
    }
    const caught = (ticks: number[]) => accents.filter(({ at }) => ticks.some((t) => t >= toTicks(at) && t < toTicks(at + 0.35))).length / accents.length
    let [before, after, plain, moved] = [0, 0, 0, 0]
    for (let i = 0; i < 12; i++) {
      const [without, withThem] = [strokes([]), strokes(accents)]
      before += caught(without) / 12
      after += caught(withThem) / 12
      plain += without.length
      moved += withThem.length
    }
    expect(after).toBeGreaterThan(0.65)
    expect(after).toBeGreaterThan(before + 0.2)
    expect(moved).toBeLessThan(plain * 1.35)
  })
})
