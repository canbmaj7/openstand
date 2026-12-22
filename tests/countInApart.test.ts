import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { DEFAULT_VOLUMES, parseVolumes } from '../src/audio/mixerState'
import { masterGainFor } from '../src/audio/player'
import { renderWav } from '../src/audio/renderWav'
import { arrange, CHANNELS } from '../src/engine/arrange'
import { chartFromMeasures } from '../src/music/chart'
import { getStyle } from '../src/styles'

const chart = chartFromMeasures({ title: 'Count', style: 'medium-swing', key: 0, bpm: 120 }, [['C7'], ['F7']])
const bytes = readFileSync('public/soundfonts/openstand.sf3')
const soundBank = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)

/** Average level of the count-in, in dB, with everything but the given channels turned off. */
async function level(countInApart: boolean, volumes: Record<number, number>, style = 'medium-swing') {
  const { midi, timeline } = arrange(chart, getStyle(style), 0, 1, {}, 120, { countInApart })
  const wav = await renderWav(midi, soundBank.slice(0), {
    volumes: { [CHANNELS.bass]: 0, [CHANNELS.comp]: 0, [CHANNELS.second]: 0, [CHANNELS.drums]: 0, [CHANNELS.count]: 0, ...volumes },
    masterGain: masterGainFor(100),
  })
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength)
  const samples = Math.floor(timeline.countIn * 0.5 * view.getUint32(24, true) * 0.95) * 2
  let sum = 0
  for (let i = 0; i < samples; i++) sum += (view.getInt16(44 + i * 2, true) / 32768) ** 2
  return 10 * Math.log10(sum / samples + 1e-12)
}

test('the count-in is heard with the drums off, as loud as it was among them', { timeout: 60_000 }, async () => {
  const among = await level(false, { [CHANNELS.drums]: DEFAULT_VOLUMES.drums })
  const apart = await level(true, { [CHANNELS.count]: DEFAULT_VOLUMES.count })
  expect(Math.abs(apart - among)).toBeLessThan(1)
  expect(await level(false, {})).toBeLessThan(-80)
  expect(await level(true, { [CHANNELS.count]: 40 })).toBeLessThan(apart - 6)
  expect(await level(true, { [CHANNELS.drums]: DEFAULT_VOLUMES.drums })).toBeLessThan(-80)
})

test('settings saved before it existed get the usual volume', () => {
  expect(parseVolumes(JSON.stringify({ drums: 20 })).count).toBe(DEFAULT_VOLUMES.count)
})
