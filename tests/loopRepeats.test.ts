import { describe, expect, it } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { practiceOrder } from '../src/engine/timeline'
import { startBeatFor } from '../src/music/practice'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle } from '../src/styles'
import { positionAt } from '../src/ui/playbackPosition'

// A: bars 0-3, repeated with a first ending (2-3) and a second ending (4-5); B: 6-7
const chart = chartFromMeasures(
  { title: 't', style: 'medium-swing', key: 0, bpm: 120 },
  [['C'], ['F'], ['G7'], ['C'], ['A7'], ['D-'], ['F'], ['G7']],
)
Object.assign(chart.bars[0], { section: 'A', repeatStart: true })
Object.assign(chart.bars[2], { ending: 1 })
Object.assign(chart.bars[3], { repeatEnd: true })
Object.assign(chart.bars[4], { ending: 2 })
Object.assign(chart.bars[6], { section: 'B' })

describe('a loop follows the repeats inside it', () => {
  it('plays both endings of a looped section', () => {
    expect(practiceOrder(chart, [0, 5])).toEqual([0, 1, 2, 3, 0, 1, 4, 5])
  })
  it('keeps to the bars when the range stops at the first ending', () => {
    expect(practiceOrder(chart, [0, 3])).toEqual([0, 1, 2, 3])
  })
  it('keeps to the bars of a part of the repeat', () => {
    expect(practiceOrder(chart, [1, 1])).toEqual([1])
    expect(practiceOrder(chart, [6, 7])).toEqual([6, 7])
  })
  it('plays as written what the tune never plays through', () => {
    expect(practiceOrder(chart, [2, 5])).toEqual([2, 3, 4, 5])
  })
})

describe('a start in the middle is counted in', () => {
  const { timeline } = arrange(chart, getStyle('medium-swing'), 0, 1, {}, undefined, {
    countInApart: true,
    leadInTo: (made) => startBeatFor(made, 6, 0, chart),
  })

  it('shows the count just before the picked bar, then the bar', () => {
    const at = timeline.leadIn!
    expect(positionAt(timeline, at - timeline.countIn)).toMatchObject({ measure: -1, countIn: 1 })
    expect(positionAt(timeline, at - 0.5)).toMatchObject({ measure: -1, countIn: 4 })
    expect(positionAt(timeline, at)).toMatchObject({ measure: 6, countIn: 0 })
  })
})
