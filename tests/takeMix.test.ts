import { expect, test } from 'vitest'
import { encodeWav, isMixed, mixParts, NO_MIX } from '../src/audio/takeMix'

const pulse = (at: number, level: number, length = 100) => Float32Array.from({ length }, (_, i) => (i === at ? level : 0))

test('as recorded, the two are simply added', () => {
  const [left, right] = mixParts([pulse(10, 0.25)], [pulse(10, 0.5), pulse(20, 0.5)], 1000, NO_MIX)
  expect(left[10]).toBeCloseTo(0.75)
  expect([right[10], right[20]]).toEqual([0.25, 0.5])
  expect(isMixed(NO_MIX)).toBe(false)
})

test('the player moves earlier or later, the band stays', () => {
  const at = (shift: number) => mixParts([pulse(50, 0.25)], [pulse(50, 0.5)], 1000, { balance: 0, shift })[0]
  expect([at(20)[30], at(20)[50]]).toEqual([0.25, 0.5])
  expect([at(-20)[70], at(-20)[50]]).toEqual([0.25, 0.5])
  expect(at(-20)).toHaveLength(120) // nothing cut off at the end
})

test('the balance is the difference between the two, and nothing clips', () => {
  const [left] = mixParts([pulse(1, 0.1)], [pulse(2, 0.1)], 1000, { balance: 12, shift: 0 })
  expect(20 * Math.log10(left[1] / left[2])).toBeCloseTo(12)
  const [loud] = mixParts([pulse(1, 0.9)], [pulse(1, 0.9)], 1000, NO_MIX)
  expect(loud[1]).toBeCloseTo(0.99)
})

test('writes a stereo WAV', () => {
  const wav = encodeWav([Float32Array.of(0, 1), Float32Array.of(-1, 0)], 44100)
  const view = new DataView(wav.buffer)
  expect(new TextDecoder().decode(wav.slice(0, 4))).toBe('RIFF')
  expect([view.getUint32(24, true), view.getUint32(40, true)]).toEqual([44100, 8])
  expect([view.getInt16(46, true), view.getInt16(48, true)]).toEqual([-32767, 32767])
})
