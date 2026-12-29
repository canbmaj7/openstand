import { expect, test } from 'vitest'
import { generateBass } from '../src/engine/bass'
import { withLevel } from '../src/engine/build'
import { buildTimeline } from '../src/engine/timeline'
import { chartFromMeasures } from '../src/music/chart'
import { STYLES } from '../src/styles'
import { BALANCE } from '../src/styles/balance'

const chart = chartFromMeasures({ title: 'T', style: 'soul', key: 0, bpm: 120 }, [['A-7'], ['D7'], ['G^7'], ['C^7'], ['F#h7'], ['B7'], ['E-7'], ['E7']])

test('the balance names real styles and stays small', () => {
  for (const [id, parts] of Object.entries(BALANCE)) {
    expect(STYLES.find((s) => s.id === id)?.balance, id).toEqual(parts)
    for (const decibels of Object.values(parts)) expect(Math.abs(decibels)).toBeLessThanOrEqual(6)
  }
})

test('six decibels up and down again is where it started', () => {
  const note = { tick: 0, channel: 1, note: 60, velocity: 70, duration: 10 }
  expect(withLevel([note], 6)[0].velocity).toBeGreaterThan(90)
  expect(withLevel(withLevel([note], 6), -6)[0].velocity).toBe(70)
  expect(withLevel([note])[0]).toBe(note)
})

test('a bass that plays patterns stays low, however long it plays', () => {
  // Many choruses: the notes are drawn by chance, and the mean of a few now and then strays over the line
  const { slots } = buildTimeline(chart, 0, 30, { countIn: 'off' })
  for (const style of STYLES) {
    if (style.bass.mode !== 'pattern') continue
    const roots = generateBass(slots, style.bass, style.swing, style.bass, style.family).filter((e) => slots.some((s) => Math.abs(s.start * 480 - e.tick) < 40))
    if (!roots.length) continue
    const mean = roots.reduce((sum, e) => sum + e.note, 0) / roots.length
    expect(mean, style.id).toBeLessThan((style.bass.range?.[0] ?? 28) + 14)
  }
})
