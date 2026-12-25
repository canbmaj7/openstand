import { expect, test } from 'vitest'
import { arrange } from '../src/engine/arrange'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle } from '../src/styles'
import { withSounds } from '../src/styles/sounds'
import { BasicMIDI } from 'spessasynth_core'

const SWIRL = 40
const chart = chartFromMeasures({ title: 'T', style: 'ballad', key: 0, bpm: 66, time: [4, 4] }, Array.from({ length: 8 }, () => ['C^7']))
const swirls = (kit: number | null) => {
  const { midi } = arrange(chart, withSounds(getStyle('ballad'), { bass: null, comp: null, drums: kit }), 0, 1)
  return BasicMIDI.fromArrayBuffer(new Uint8Array(midi).buffer).tracks.flatMap((t) => t.events).filter((e) => e.statusByte === 0x99 && e.data[0] === SWIRL).length
}

test('the wires go round on the snare with brushes, and only with brushes', () => {
  expect(swirls(null)).toBeGreaterThan(24)
  // On other kits the same key is a rimshot
  expect(swirls(0)).toBe(0)
})
