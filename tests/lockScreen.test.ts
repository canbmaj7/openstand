import { expect, test } from 'vitest'
import { silentWav } from '../src/audio/lockScreen'

test('the silent recording is a valid WAV, longer than the five seconds browsers ask for', () => {
  const wav = silentWav()
  const view = new DataView(wav.buffer)
  expect(String.fromCharCode(...wav.slice(0, 4), ...wav.slice(8, 16))).toBe('RIFFWAVEfmt ')
  expect(view.getUint32(4, true)).toBe(wav.length - 8)
  expect(view.getUint32(40, true)).toBe(wav.length - 44)
  expect((wav.length - 44) / view.getUint32(28, true)).toBeGreaterThan(5)
  expect(wav.slice(44).every((sample) => sample === 128)).toBe(true)
})
