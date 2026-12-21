import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { generateComp } from '../src/engine/comp'
import { planPhrases } from '../src/engine/phrases'
import { buildTimeline } from '../src/engine/timeline'
import { readLibrary } from '../src/library/tuneLibrary'
import { chartFromMeasures, type TimeSignature } from '../src/music/chart'
import { getStyle } from '../src/styles'
import { withSounds } from '../src/styles/sounds'
import type { CompPart, CompPhrase } from '../src/styles/types'

const part = (...phrases: CompPhrase[]): CompPart => ({
  program: 0,
  voicing: 'rootless',
  velocity: [60, 60],
  rhythms: { '4': [[[0, 1]]], '2': [[[0, 1]]] },
  phrases: { '4': phrases },
})

function plan(measures: string[][], comp: CompPart, time: TimeSignature = [4, 4], choruses = 1) {
  const timeline = buildTimeline(chartFromMeasures({ title: 'T', style: 'medium-swing', key: 0, bpm: 120, time }, measures), 0, choruses)
  const slots = timeline.slots.filter((s) => s.measure >= 0)
  const planned = planPhrases(slots, () => comp)
  return slots.map((s) => planned.get(s)?.map(([at]) => at))
}

describe('comping phrases', () => {
  test('run over the bars and start again when they end', () => {
    const comp = part([[[0, 1]], [[1.5, 0.5]], [], [[2, 1]]])
    expect(plan([['C'], ['F'], ['C'], ['G7'], ['C']], comp)).toEqual([[0], [1.5], [], [2], [0]])
  })

  test('a hit just before a change plays the coming chord, once', () => {
    const push = part([[[3.5, 0.5]], [[2.5, 1]]])
    expect(plan([['C'], ['F'], ['C']], push)).toEqual([[], [-0.5, 2.5], [3.5]])
    // The next phrase starts on the beat the push has already played
    expect(plan([['C'], ['F']], part([[[0, 1], [3.5, 0.5]]]))).toEqual([[0], [-0.5, 3.5]])
    // Inside the bar as well
    expect(plan([['D-7', 'G7']], part([[[0, 1], [1.5, 1]]]))).toEqual([[0], [-0.5]])
  })

  test('both chords of a bar are heard, even where the phrase rests', () => {
    expect(plan([['D-7', 'G7']], part([[]]))).toEqual([[0], [0]])
  })

  test('odd bars and bars full of chords are left to the rhythms', () => {
    const comp = part([[[0, 1]]])
    expect(plan([['C', 'A-', 'D-', 'G7']], comp)).toEqual([undefined, undefined, undefined, undefined])
    expect(plan([['C'], ['F']], comp, [5, 4])).toEqual([undefined, undefined])
  })

  test('the pattern strummed by a guitar in a jazz style is kept', () => {
    expect(withSounds(getStyle('medium-swing'), { bass: null, comp: 26, drums: null }).comp.phrases).toBeUndefined()
  })
})

test('on every library tune the chords stay inside their time and never fall silent for long', async () => {
  const library = await readLibrary(readFileSync('public/library/tunes.txt', 'utf8'))
  for (const { chart } of library) {
    const style = getStyle(chart.style)
    if (!style.comp.phrases) continue
    const slots = buildTimeline(chart, 0, 1).slots.filter((s) => s.measure >= 0)
    const planned = planPhrases(slots, () => style.comp)
    let heard = slots[0].start
    let end = heard
    for (const slot of slots) {
      if (slot.start - end > 0.01) heard = slot.start // the chart itself rests here (N.C.)
      end = slot.start + slot.beats
      const hits = planned.get(slot)
      if (!hits) heard = slot.start
      for (const [at, dur] of hits ?? []) {
        expect(at).toBeGreaterThanOrEqual(-0.5)
        expect(dur, `${chart.title} bar ${slot.measure + 1}`).toBeGreaterThan(0.1)
        expect(at + dur).toBeLessThanOrEqual(slot.beats)
        expect(slot.start + at - heard, `${chart.title} bar ${slot.measure + 1}`).toBeLessThan(12)
        heard = slot.start + at
      }
    }
    expect(generateComp(slots, style.comp, style.swing, 0).length).toBeGreaterThan(0)
  }
}, 60_000)
