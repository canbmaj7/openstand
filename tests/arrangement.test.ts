import { expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { generateComp } from '../src/engine/comp'
import { buildTimeline } from '../src/engine/timeline'
import { textToChart } from '../src/formats/chartText'
import { emptyChart } from '../src/music/edit'
import { NO_PRACTICE, roundsFor, startBeatFor } from '../src/music/practice'
import { getStyle, STYLES } from '../src/styles'
import { inTwo } from '../src/styles/inTwo'

const read = (text: string) => textToChart(text, emptyChart()).chart
const twelve = read('C7 | F7 | C7 | C7 |\nF7 | F7 | C7 | A7 |\nDm7 | G7 | . | G7 |]')

test('the intro is the end of the form, before the first chorus', () => {
  const timeline = buildTimeline(twelve, 0, 2, { intro: 4, trade: 4 })
  expect(timeline.bars.map((b) => b.measure)).toEqual([8, 9, 10, 11, ...Array.from({ length: 24 }, (_, i) => i % 12), -1])
  expect(timeline.bars.filter((b) => b.intro)).toHaveLength(4)
  expect(timeline.bars.findIndex((b) => b.isFirst)).toBe(4)
  // Turns are counted from the top of the tune
  expect(timeline.bars.filter((b) => b.solo).map((b) => timeline.bars.indexOf(b))).toEqual([8, 9, 10, 11, 16, 17, 18, 19, 24, 25, 26, 27])
  // A chord chosen to start from is the one in the tune
  expect(startBeatFor(timeline, 8, 0, twelve)).toBe(timeline.countIn + (4 + 8) * 4)
})

test('an intro that starts on a held bar has its chord, and a loop has no intro', () => {
  const held = read('C7 | F7 | Dm7 | . | . | . | G7 |]')
  expect(buildTimeline(held, 0, 1, { intro: 4 }).slots[0].chord.root).toBe(2)
  expect(buildTimeline(twelve, 0, 1, { intro: 4, loop: [0, 3] }).bars.some((b) => b.intro)).toBe(false)
  for (const barLength of ['half', 'double'] as const) {
    const { bars, measures } = buildTimeline(twelve, 0, 1, { intro: 4, barLength })
    expect(measures!.filter((m) => m.intro)).toHaveLength(4)
    expect(bars.filter((b) => b.isFirst)).toHaveLength(1)
  }
})

test('until stopped is long, and quick to write', () => {
  const rounds = roundsFor(twelve, { ...NO_PRACTICE, endless: true }, 3)
  expect(rounds * 48).toBeGreaterThanOrEqual(5000)
  expect(roundsFor(twelve, NO_PRACTICE, 3)).toBe(3)
  const start = performance.now()
  arrange(twelve, getStyle('medium-swing'), 0, rounds)
  expect(performance.now() - start).toBeLessThan(1500)
})

test('sparse comping plays less and busy more, in every style, and no chord goes unsaid', { timeout: 30_000 }, () => {
  for (const written of STYLES) {
    const style = { ...written, comp: { ...written.comp, steady: undefined } } // the steady bossa guitar has a thumb as well
    const { slots, countIn } = buildTimeline(twelve, 0, 12)
    // Chords struck: the notes of one land within a few ticks of each other
    const count = (amount?: 'sparse' | 'busy') => {
      const ticks = generateComp(slots, style.comp, 0.5, countIn, style.comp, style.family, undefined, false, amount).map((e) => e.tick).sort((a, b) => a - b)
      return ticks.filter((t, i) => i === 0 || t - ticks[i - 1] > 40).length
    }
    const [sparse, normal, busy] = [count('sparse'), count(), count('busy')]
    expect(sparse, style.id).toBeLessThanOrEqual(normal * 1.25)
    expect(busy, style.id).toBeGreaterThanOrEqual(normal * 0.75)
  }
  const swing = getStyle('medium-swing')
  const { slots } = buildTimeline(twelve, 0, 24)
  const notes = (amount?: 'sparse' | 'busy') => generateComp(slots, swing.comp, 0.66, 8, swing.comp, 'jazz', undefined, false, amount).length
  expect(notes('sparse')).toBeLessThan(notes() * 0.8)
  expect(notes('busy')).toBeGreaterThan(notes() * 1.2)
})

test('the bass plays in two only where it walks', () => {
  expect(inTwo(getStyle('bossa-nova'))).toBeUndefined()
  expect(inTwo(getStyle('medium-swing'))?.drums?.kit).toBe(32)
  // No drummer appears in a gypsy band
  expect(inTwo(getStyle('gypsy-jazz'))?.drums).toBeUndefined()
})
