import { expect, test } from 'vitest'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { positionAt, sameMoment } from '../src/ui/playbackPosition'

const timeline = buildTimeline(chartFromMeasures({ title: 'M', style: 'medium-swing', key: 0, bpm: 120 }, [['C7', 'F7'], ['G7']]), 0, 1, { countIn: 'off' })
const same = (a: number, b: number) => sameMoment(positionAt(timeline, a), positionAt(timeline, b))

test('the app is drawn again four times a beat, and at once for a new chord or bar', () => {
  expect(same(0, 0.24)).toBe(true)
  expect(same(0.2, 0.26)).toBe(false)
  expect(same(1.99, 2)).toBe(false)
  expect(same(3.99, 4)).toBe(false)
  expect(same(0, 4)).toBe(false)
  expect(sameMoment(null, null)).toBe(true)
  expect(sameMoment(null, positionAt(timeline, 0))).toBe(false)
  let draws = 0
  let before = positionAt(timeline, 0)
  for (let frame = 1; frame < 240; frame++) {
    const now = positionAt(timeline, frame / 30)
    if (!sameMoment(before, now)) draws++
    before = sameMoment(before, now) ? before : now
  }
  expect(draws).toBeLessThanOrEqual(32)
})
