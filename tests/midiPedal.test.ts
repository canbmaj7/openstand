import { expect, test } from 'vitest'
import { assignPedal, createPressReader, parsePedalSettings } from '../src/ui/midiPedal'

test('a press is read once, on any channel; releases are silent', () => {
  const read = createPressReader()
  expect(read([0xb0, 64, 127])).toBe('cc 64')
  expect(read([0xb0, 64, 100])).toBeNull()
  expect(read([0xb0, 64, 0])).toBeNull()
  expect(read([0xb3, 64, 127])).toBe('cc 64')
  expect(read([0x90, 60, 90])).toBe('note 60')
  expect(read([0x90, 60, 0])).toBeNull()
  expect(read([0x80, 60, 0])).toBeNull()
  expect(read([0xc0, 3])).toBe('program 3')
  expect(read([0xb0, 123, 127])).toBeNull()
  expect(read([0xf8])).toBeNull()
})

test('a pedal does one thing, and broken settings start again', () => {
  expect(assignPedal({ toggle: 'cc 64' }, 'next', 'cc 64')).toEqual({ next: 'cc 64' })
  expect(parsePedalSettings('{"on":true,"map":{"toggle":"cc 64","next":"x"}}')).toEqual({ on: true, map: { toggle: 'cc 64' } })
  expect(parsePedalSettings('{')).toEqual({ on: false, map: {} })
})
