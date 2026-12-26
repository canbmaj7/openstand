import { expect, test } from 'vitest'
import { judge, toneLevel } from '../src/audio/headphoneCheck'

const RATE = 44100
const SIZE = 32768

/** Tones of the given amplitudes over a little noise, always the same. */
function room(tones: Record<number, number>, noise = 0.001, delay = 0): Float32Array {
  let seed = 7
  return Float32Array.from({ length: SIZE }, (_, i) => {
    seed = (seed * 16807) % 2147483647
    const hiss = noise * (seed / 1073741823.5 - 1)
    if (i < delay) return hiss
    return Object.entries(tones).reduce((sum, [hz, amp]) => sum + amp * Math.sin((2 * Math.PI * Number(hz) * i) / RATE), hiss)
  })
}
const chord = (amp: number) => ({ 660: amp, 990: amp, 1485: amp })

test('measures how loud a pitch is', () => {
  expect(toneLevel(room({ 990: 0.1 }, 0), RATE, 990)).toBeCloseTo(0.1, 3)
  expect(toneLevel(room({ 990: 0.1 }, 0), RATE, 660)).toBeLessThan(0.0001)
})

test('hears the band through a speaker, also quietly and late', () => {
  expect(judge(room({}), room(chord(0.05)), RATE)).toBe('leaks')
  expect(judge(room({}), room(chord(0.002)), RATE)).toBe('leaks')
  expect(judge(room({}), room(chord(0.01), 0.001, SIZE / 2), RATE)).toBe('leaks')
})

test('a quiet room, a hum that was there before and a single note are not the band', () => {
  expect(judge(room({}), room({}), RATE)).toBe('clear')
  expect(judge(room({}, 0.02), room({}, 0.02), RATE)).toBe('clear')
  expect(judge(room(chord(0.01)), room(chord(0.01)), RATE)).toBe('clear')
  expect(judge(room({}), room({ 660: 0.1 }), RATE)).toBe('clear')
})

test('tells a microphone that gives nothing', () => {
  expect(judge(new Float32Array(SIZE), new Float32Array(SIZE), RATE)).toBe('silent')
})
