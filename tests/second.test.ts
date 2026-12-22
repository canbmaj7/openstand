import { expect, test } from 'vitest'
import { BasicMIDI } from 'spessasynth_core'
import { arrange, CHANNELS } from '../src/engine/arrange'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle, STYLES } from '../src/styles'
import { SECOND } from '../src/styles/second'

const chart = chartFromMeasures({ title: 'Two', style: 'reggae', key: 0, bpm: 90 }, [['C'], ['F', 'G7'], ['A-'], ['F']])
const hits = (id: string, practice = {}) => {
  const { midi } = arrange(chart, getStyle(id), 0, 1, { countIn: 'off', ...practice })
  const parsed = BasicMIDI.fromArrayBuffer(midi.slice().buffer)
  return parsed.tracks.flatMap((t) => t.events).filter((e) => e.statusByte === (0x90 | CHANNELS.second) && e.data[1] > 0)
}

test('every style named here exists and hears its second instrument', () => {
  for (const id of Object.keys(SECOND)) {
    expect(STYLES.some((s) => s.id === id), id).toBe(true)
    expect(hits(id).length, id).toBeGreaterThan(4)
  }
})

test('a jazz band stays as it was', () => {
  expect(getStyle('medium-swing').second).toBeUndefined()
  expect(hits('medium-swing')).toHaveLength(0)
})

test('it plays only thirds and sevenths when asked to', () => {
  const at = (practice: object) => Math.max(...Object.values(Object.groupBy(hits('gospel', practice), (e) => String(Math.round(e.ticks / 60)))).map((g) => g!.length))
  expect(at({ guideTones: true })).toBeLessThanOrEqual(2)
})
