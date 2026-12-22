import { expect, test } from 'vitest'
import { fileExtension, roundTrip } from '../src/audio/takeRecorder'

test('the band is delayed by what the output and the microphone add, within a second', () => {
  expect(roundTrip(0.03, 0.01)).toBeCloseTo(0.04)
  expect(roundTrip(0.03, undefined)).toBeCloseTo(0.05)
  expect(roundTrip(-0.3, 0.01)).toBe(0)
  expect(roundTrip(3, 0)).toBe(1)
})

test('takes are saved with the ending of their format', () => {
  expect(fileExtension('audio/mp4;codecs=mp4a.40.2')).toBe('m4a')
  expect(fileExtension('audio/webm;codecs=opus')).toBe('webm')
})
